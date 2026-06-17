<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use App\Models\TicketViolation;
use App\Models\Violator;
use App\Models\Vehicle;
use App\Models\ViolationType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

class TicketController extends Controller
{
    // GET ALL TICKETS (Admin & Staff)
    public function index()
    {
        $tickets = Ticket::with(['violator', 'vehicle', 'enforcer', 'violations.violationType'])
            ->orderBy('created_at', 'desc')
            ->get();

        // Calculate total fine for each ticket
        $tickets->each(function ($ticket) {
            $ticket->total_fine = $ticket->violations->sum('fine_amount');
        });

        return response()->json($tickets);
    }

    // GET SINGLE TICKET
    public function show($id)
    {
        $ticket = Ticket::with(['violator', 'vehicle', 'enforcer', 'violations.violationType'])
            ->findOrFail($id);

        $ticket->total_fine = $ticket->violations->sum('fine_amount');

        return response()->json($ticket);
    }

    // PUBLIC TICKET VIEW (No authentication)
    public function publicShow($ticketNumber)
    {
        $ticket = Ticket::with(['violator', 'vehicle', 'enforcer', 'violations.violationType'])
            ->where('ticket_number', $ticketNumber)
            ->first();

        if (!$ticket) {
            return response()->json(['message' => 'Ticket not found'], 404);
        }

        $ticket->total_fine = $ticket->violations->sum('fine_amount');

        return response()->json($ticket);
    }

    // GENERATE TICKET NUMBER
    private function generateTicketNumber()
    {
        $date = now()->format('Ymd');
        $lastTicket = Ticket::whereDate('created_at', now()->toDateString())
            ->orderBy('ticket_id', 'desc')
            ->first();

        if ($lastTicket) {
            $lastNumber = intval(substr($lastTicket->ticket_number, -4));
            $newNumber = str_pad($lastNumber + 1, 4, '0', STR_PAD_LEFT);
        } else {
            $newNumber = '0001';
        }

        return "TKT-{$date}-{$newNumber}";
    }

    // CREATE TICKET (Mobile Enforcer) - WITH MULTIPLE VIOLATIONS
    public function store(Request $request)
    {
        // Check if user is enforcer
        if ($request->user()->role !== 'enforcer') {
            return response()->json(['message' => 'Only enforcers can create tickets'], 403);
        }

        $validator = Validator::make($request->all(), [
            'violator_id' => 'required|exists:violators,violator_id',
            'vehicle_id' => 'required|exists:vehicles,vehicle_id',
            'violation_ids' => 'required|array|min:1',
            'violation_ids.*' => 'exists:violation_types,violation_id',
            'location' => 'required|string',
            'latitude' => 'nullable|numeric',
            'longitude' => 'nullable|numeric',
            'violation_datetime' => 'required|date',
            'remarks' => 'nullable|string'
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        DB::beginTransaction();

        try {
            // Create ticket
            $ticketNumber = $this->generateTicketNumber();
            
            $ticket = Ticket::create([
                'ticket_number' => $ticketNumber,
                'violator_id' => $request->violator_id,
                'vehicle_id' => $request->vehicle_id,
                'enforcer_id' => $request->user()->user_id,
                'location' => $request->location,
                'latitude' => $request->latitude,
                'longitude' => $request->longitude,
                'violation_datetime' => $request->violation_datetime,
                'remarks' => $request->remarks,
                'status' => 'issued'
            ]);

            // Create ticket violations (multiple)
            foreach ($request->violation_ids as $violationId) {
                $violationType = ViolationType::find($violationId);
                
                TicketViolation::create([
                    'ticket_id' => $ticket->ticket_id,
                    'violation_id' => $violationId,
                    'fine_amount' => $violationType->fine_amount,
                    'demerit_points' => $violationType->demerit_points,
                ]);
            }

            // Update repeat offender tracking
            $this->updateRepeatOffender($request->violator_id);

            DB::commit();

            // Load relationships
            $ticket->load(['violator', 'vehicle', 'violations.violationType']);
            $ticket->total_fine = $ticket->violations->sum('fine_amount');

            return response()->json([
                'message' => 'Ticket created successfully',
                'ticket' => $ticket
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Ticket creation failed: ' . $e->getMessage());
            return response()->json(['message' => 'Failed to create ticket'], 500);
        }
    }

    // UPDATE REPEAT OFFENDER
    private function updateRepeatOffender($violatorId)
    {
        $violator = Violator::find($violatorId);
        
        // Get all tickets for this violator
        $tickets = Ticket::where('violator_id', $violatorId)->get();
        $totalViolations = $tickets->count();
        
        // Get all ticket violations
        $ticketIds = $tickets->pluck('ticket_id');
        $ticketViolations = TicketViolation::whereIn('ticket_id', $ticketIds)->get();
        
        $totalDemeritPoints = $ticketViolations->sum('demerit_points');
        $totalFines = $ticketViolations->sum('fine_amount');
        
        $repeatOffender = \App\Models\RepeatOffender::updateOrCreate(
            ['violator_id' => $violatorId],
            [
                'total_violations' => $totalViolations,
                'total_demerit_points' => $totalDemeritPoints,
                'total_fines' => $totalFines,
                'last_violation_date' => now(),
            ]
        );

        // Flag repeat offender (if more than threshold)
        $threshold = \App\Models\Setting::where('setting_key', 'repeat_offender_threshold')->first();
        $thresholdValue = $threshold ? intval($threshold->setting_value) : 3;
        
        if ($totalViolations >= $thresholdValue && !$repeatOffender->is_flagged) {
            $repeatOffender->update([
                'is_flagged' => true,
                'flag_reason' => "Exceeded {$thresholdValue} violation(s)"
            ]);
        }
    }

    // UPDATE TICKET STATUS (Admin only)
    public function updateStatus(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'status' => 'required|in:issued,paid,contested,dismissed,partial_paid'
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $ticket = Ticket::findOrFail($id);
        $oldStatus = $ticket->status;
        $ticket->update(['status' => $request->status]);

        // Create notification if status changed to paid
        if ($request->status === 'paid' && $oldStatus !== 'paid') {
            \App\Models\Notification::create([
                'user_id' => $ticket->enforcer_id,
                'title' => 'Ticket Paid',
                'message' => "Ticket {$ticket->ticket_number} has been paid",
                'type' => 'ticket_paid',
                'related_entity_type' => 'ticket',
                'related_entity_id' => $ticket->ticket_id,
            ]);
        }

        return response()->json([
            'message' => 'Ticket status updated successfully',
            'ticket' => $ticket
        ]);
    }

    // DELETE TICKET (Admin only)
    public function destroy($id)
    {
        $ticket = Ticket::findOrFail($id);
        
        // Delete associated ticket violations first (cascade will handle)
        $ticket->delete();

        return response()->json([
            'message' => 'Ticket deleted successfully'
        ]);
    }

    // GET MY TICKETS (Mobile Enforcer)
    public function getMyTickets(Request $request)
    {
        $tickets = Ticket::with(['violator', 'vehicle', 'violations.violationType'])
            ->where('enforcer_id', $request->user()->user_id)
            ->orderBy('created_at', 'desc')
            ->get();

        $tickets->each(function ($ticket) {
            $ticket->total_fine = $ticket->violations->sum('fine_amount');
        });

        return response()->json($tickets);
    }

    // SEARCH TICKETS (Admin & Staff)
    public function search(Request $request)
    {
        $query = Ticket::with(['violator', 'vehicle', 'violations.violationType']);

        if ($request->has('ticket_number')) {
            $query->where('ticket_number', 'like', "%{$request->ticket_number}%");
        }

        if ($request->has('plate_number')) {
            $query->whereHas('vehicle', function ($q) use ($request) {
                $q->where('platenumber', 'like', "%{$request->plate_number}%");
            });
        }

        if ($request->has('violator_name')) {
            $query->whereHas('violator', function ($q) use ($request) {
                $q->where('firstname', 'like', "%{$request->violator_name}%")
                  ->orWhere('lastname', 'like', "%{$request->violator_name}%");
            });
        }

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        if ($request->has('date_from') && $request->has('date_to')) {
            $query->whereBetween('violation_datetime', [$request->date_from, $request->date_to]);
        }

        $tickets = $query->orderBy('created_at', 'desc')->get();

        $tickets->each(function ($ticket) {
            $ticket->total_fine = $ticket->violations->sum('fine_amount');
        });

        return response()->json($tickets);
    }

public function statistics()
{
    try {
        $totalTickets = Ticket::count();
        $paidTickets = Ticket::where('status', 'paid')->count();
        $issuedTickets = Ticket::where('status', 'issued')->count();
        $contestedTickets = Ticket::where('status', 'contested')->count();
        $dismissedTickets = Ticket::where('status', 'dismissed')->count();
        
        // Calculate total fines from ticket_violations
        $totalFines = \App\Models\TicketViolation::sum('fine_amount');
        $collectedFines = \App\Models\TicketViolation::whereHas('ticket', function ($q) {
            $q->where('status', 'paid');
        })->sum('fine_amount');
        
        $collectionRate = $totalFines > 0 ? round(($collectedFines / $totalFines) * 100, 2) : 0;
        
        return response()->json([
            'total_tickets' => $totalTickets,
            'paid_tickets' => $paidTickets,
            'issued_tickets' => $issuedTickets,
            'contested_tickets' => $contestedTickets,
            'dismissed_tickets' => $dismissedTickets,
            'total_fines' => (float) $totalFines,
            'collected_fines' => (float) $collectedFines,
            'collection_rate' => (float) $collectionRate,
        ]);
    } catch (\Exception $e) {
        Log::error('Statistics error: ' . $e->getMessage());
        return response()->json([
            'total_tickets' => 0,
            'paid_tickets' => 0,
            'issued_tickets' => 0,
            'contested_tickets' => 0,
            'dismissed_tickets' => 0,
            'total_fines' => 0,
            'collected_fines' => 0,
            'collection_rate' => 0,
        ]);
    }
}
}