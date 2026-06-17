<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\EnforcerAttendance;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;

class AttendanceController extends Controller
{
    // Get all attendance records (Admin & Staff)
    public function index(Request $request)
    {
        $query = EnforcerAttendance::with('enforcer');

        if ($request->filled('date_from')) {
            $query->whereDate('date', '>=', $request->date_from);
        }
        
        if ($request->filled('date_to')) {
            $query->whereDate('date', '<=', $request->date_to);
        }

        if ($request->filled('enforcer_id')) {
            $query->where('enforcer_id', $request->enforcer_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $attendances = $query->orderBy('date', 'desc')->get();
        return response()->json($attendances);
    }

    // Get single attendance record
    public function show($id)
    {
        $attendance = EnforcerAttendance::with('enforcer')->findOrFail($id);
        return response()->json($attendance);
    }

    // Get attendance for authenticated enforcer (HISTORY)
    public function getMyAttendance(Request $request)
    {
        $enforcerId = $request->user()->user_id;
        
        $attendances = EnforcerAttendance::where('enforcer_id', $enforcerId)
            ->orderBy('date', 'desc')
            ->get();

        return response()->json($attendances);
    }

    // Alias for getMyAttendance - for mobile compatibility
    public function getMyAttendanceHistory(Request $request)
    {
        return $this->getMyAttendance($request);
    }

    // Get attendance by enforcer ID (for web admin)
    public function getByEnforcer(Request $request, $enforcerId)
    {
        $query = EnforcerAttendance::with('enforcer')
            ->where('enforcer_id', $enforcerId);

        if ($request->filled('month') && $request->filled('year')) {
            $query->whereYear('date', $request->year)
                  ->whereMonth('date', $request->month);
        }

        $attendances = $query->orderBy('date', 'desc')->get();
        return response()->json($attendances);
    }

    // Get today's attendance for an enforcer (for mobile)
    public function getTodayAttendance(Request $request)
    {
        $enforcerId = $request->user()->user_id;
        $today = now()->toDateString();

        $attendance = EnforcerAttendance::where('enforcer_id', $enforcerId)
            ->where('date', $today)
            ->first();

        // Add full photo URLs
        if ($attendance) {
            if ($attendance->time_in_photo) {
                $attendance->time_in_photo_url = Storage::url($attendance->time_in_photo);
            }
            if ($attendance->time_out_photo) {
                $attendance->time_out_photo_url = Storage::url($attendance->time_out_photo);
            }
        }

        return response()->json($attendance);
    }

    // Get attendance statistics
    public function statistics(Request $request)
    {
        $query = EnforcerAttendance::query();

        if ($request->filled('year')) {
            $query->whereYear('date', $request->year);
        } else {
            $query->whereYear('date', now()->year);
        }

        if ($request->filled('date_from')) {
            $query->whereDate('date', '>=', $request->date_from);
        }
        
        if ($request->filled('date_to')) {
            $query->whereDate('date', '<=', $request->date_to);
        }

        if ($request->filled('enforcer_id')) {
            $query->where('enforcer_id', $request->enforcer_id);
        }

        $totalDays = $query->count();
        $presentDays = $query->where('status', 'present')->count();
        $lateDays = $query->where('status', 'late')->count();
        $absentDays = $query->where('status', 'absent')->count();
        $onLeaveDays = $query->where('status', 'on_leave')->count();

        $totalLateMinutes = $query->sum('late_minutes');
        $totalOvertimeMinutes = $query->sum('overtime_minutes');

        return response()->json([
            'total_days' => $totalDays,
            'present_days' => $presentDays,
            'late_days' => $lateDays,
            'absent_days' => $absentDays,
            'on_leave_days' => $onLeaveDays,
            'total_late_minutes' => $totalLateMinutes,
            'total_overtime_minutes' => $totalOvertimeMinutes,
            'attendance_rate' => $totalDays > 0 ? round(($presentDays / $totalDays) * 100, 2) : 0,
        ]);
    }

    // Time In (Mobile Enforcer) - WITH PHOTO SAVING
    public function timeIn(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'photo' => 'required|string',
            'location' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $enforcerId = $request->user()->user_id;
        $today = now()->toDateString();
        $now = now();

        // Check if already timed in today
        $existing = EnforcerAttendance::where('enforcer_id', $enforcerId)
            ->where('date', $today)
            ->first();

        if ($existing && $existing->time_in) {
            return response()->json([
                'message' => 'Already timed in today',
                'attendance' => $existing,
                'already_timed_in' => true
            ], 400);
        }

        // Save photo to server storage
        $photoPath = null;
        $photoUrl = null;
        
        if ($request->photo) {
            $imageData = $request->photo;
            if (preg_match('/^data:image\/(\w+);base64,/', $imageData, $type)) {
                $imageData = substr($imageData, strpos($imageData, ',') + 1);
                $type = strtolower($type[1]);
            }
            
            $fileName = 'attendance/time_in/' . $enforcerId . '_' . $today . '_' . time() . '.jpg';
            $fullPath = storage_path('app/public/' . $fileName);
            
            // Create directory if not exists
            $dir = dirname($fullPath);
            if (!file_exists($dir)) {
                mkdir($dir, 0777, true);
            }
            
            // Save the file
            file_put_contents($fullPath, base64_decode($imageData));
            
            $photoPath = $fileName;
            
        }

        // Calculate late minutes (assuming 8:00 AM start)
        $startTime = now()->setTime(8, 0, 0);
        $lateMinutes = $now > $startTime ? $now->diffInMinutes($startTime) : 0;
        $status = $lateMinutes > 15 ? 'late' : 'present';

        $attendance = EnforcerAttendance::updateOrCreate(
            ['enforcer_id' => $enforcerId, 'date' => $today],
            [
                'time_in' => $now,
                'time_in_photo' => $photoPath,
                'time_in_location' => $request->location,
                'status' => $status,
                'late_minutes' => $lateMinutes,
            ]
        );

        return response()->json([
            'message' => 'Time in recorded successfully',
            'attendance' => $attendance,
            'status' => $status,
            'late_minutes' => $lateMinutes,
            'photo_url' => $photoUrl
        ]);
    }

    // Time Out (Mobile Enforcer) - WITH PHOTO SAVING
    public function timeOut(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'photo' => 'required|string',
            'location' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $enforcerId = $request->user()->user_id;
        $today = now()->toDateString();

        $attendance = EnforcerAttendance::where('enforcer_id', $enforcerId)
            ->where('date', $today)
            ->first();

        if (!$attendance) {
            return response()->json([
                'message' => 'No time in record found for today. Please time in first.'
            ], 400);
        }

        if ($attendance->time_out) {
            return response()->json([
                'message' => 'Already timed out today',
                'attendance' => $attendance,
                'already_timed_out' => true
            ], 400);
        }

        // Save photo to server storage
        $photoPath = null;
        $photoUrl = null;
        
        if ($request->photo) {
            $imageData = $request->photo;
            // Check if base64 data
            if (preg_match('/^data:image\/(\w+);base64,/', $imageData, $type)) {
                $imageData = substr($imageData, strpos($imageData, ',') + 1);
                $type = strtolower($type[1]);
            }
            
            // Allowed image types
            $allowedTypes = ['jpg', 'jpeg', 'png', 'gif'];
            $extension = in_array($type ?? 'jpg', $allowedTypes) ? $type : 'jpg';
            
            // Create unique filename
            $fileName = 'attendance/time_out/' . $enforcerId . '_' . $today . '_' . time() . '.' . $extension;
            $filePath = 'public/' . $fileName;
            
            // Save file
            Storage::put($filePath, base64_decode($imageData));
            $photoPath = $fileName;
            $photoUrl = Storage::url($fileName);
        }

        // Calculate overtime (assuming 5:00 PM end)
        $endTime = now()->setTime(17, 0, 0);
        $now = now();
        $overtimeMinutes = $now > $endTime ? $now->diffInMinutes($endTime) : 0;

        $attendance->update([
            'time_out' => $now,
            'time_out_photo' => $photoPath,
            'time_out_location' => $request->location,
            'overtime_minutes' => $overtimeMinutes,
        ]);

        return response()->json([
            'message' => 'Time out recorded successfully',
            'attendance' => $attendance,
            'overtime_minutes' => $overtimeMinutes,
            'photo_url' => $photoUrl
        ]);
    }
}