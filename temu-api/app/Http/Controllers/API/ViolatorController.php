<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Violator;
use Illuminate\Http\Request;

class ViolatorController extends Controller
{
    // GET ALL VIOLATORS
    public function index()
    {
        $violators = Violator::orderBy('created_at', 'desc')->get();
        return response()->json($violators);
    }

    // GET SINGLE VIOLATOR
    public function show($id)
    {
        $violator = Violator::findOrFail($id);
        return response()->json($violator);
    }

    // CREATE VIOLATOR
    public function store(Request $request)
    {
        $request->validate([
            'firstname' => 'required|string|max:50',
            'lastname' => 'required|string|max:50',
            'license' => 'required|string|unique:violators,license',
            'expiry' => 'required|date',
            'birthday' => 'required|date',
        ]);

        $violator = Violator::create($request->all());

        return response()->json([
            'message' => 'Violator created successfully',
            'violator' => $violator
        ], 201);
    }

    // UPDATE VIOLATOR
    public function update(Request $request, $id)
    {
        $violator = Violator::findOrFail($id);

        $request->validate([
            'license' => 'sometimes|string|unique:violators,license,' . $id . ',violator_id',
        ]);

        $violator->update($request->all());

        return response()->json([
            'message' => 'Violator updated successfully',
            'violator' => $violator
        ]);
    }

    // DELETE VIOLATOR
    public function destroy($id)
    {
        $violator = Violator::findOrFail($id);
        $violator->delete();

        return response()->json([
            'message' => 'Violator deleted successfully'
        ]);
    }

    // SEARCH VIOLATOR BY LICENSE
    public function searchByLicense($license)
    {
        $violator = Violator::where('license', 'like', "%{$license}%")->get();
        return response()->json($violator);
    }
}