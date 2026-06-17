<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\API\AuthController;
use App\Http\Controllers\API\TicketController;
use App\Http\Controllers\API\ViolatorController;
use App\Http\Controllers\API\VehicleController;
use App\Http\Controllers\API\ViolationController;
use App\Http\Controllers\API\UserController;
use App\Http\Controllers\API\AttendanceController;
use App\Http\Controllers\API\ReportController;

// Public routes (no authentication required)
Route::get('/public-ticket/{ticketNumber}', [TicketController::class, 'publicShow']);

// Authentication routes
Route::post('/login', [AuthController::class, 'login']);

// Protected routes (require authentication)
Route::middleware('auth:sanctum')->group(function () {
    // Auth
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/profile', [AuthController::class, 'profile']);
    
    // Tickets
    Route::get('/tickets', [TicketController::class, 'index']);
    Route::get('/tickets/statistics', [TicketController::class, 'statistics']);
    Route::get('/tickets/search', [TicketController::class, 'search']);
    Route::get('/tickets/{id}', [TicketController::class, 'show']);
    Route::post('/tickets', [TicketController::class, 'store']);
    Route::put('/tickets/{id}/status', [TicketController::class, 'updateStatus']);
    Route::delete('/tickets/{id}', [TicketController::class, 'destroy']);
    Route::get('/my-tickets', [TicketController::class, 'getMyTickets']);
    
    // Violators
    Route::get('/violators', [ViolatorController::class, 'index']);
    Route::get('/violators/{id}', [ViolatorController::class, 'show']);
    Route::post('/violators', [ViolatorController::class, 'store']);
    Route::put('/violators/{id}', [ViolatorController::class, 'update']);
    Route::delete('/violators/{id}', [ViolatorController::class, 'destroy']);
    Route::get('/violators/search/license/{license}', [ViolatorController::class, 'searchByLicense']);
    
    // Vehicles
    Route::get('/vehicles', [VehicleController::class, 'index']);
    Route::get('/vehicles/{id}', [VehicleController::class, 'show']);
    Route::post('/vehicles', [VehicleController::class, 'store']);
    Route::put('/vehicles/{id}', [VehicleController::class, 'update']);
    Route::delete('/vehicles/{id}', [VehicleController::class, 'destroy']);
    Route::get('/vehicles/search/plate/{plate}', [VehicleController::class, 'searchByPlate']);
    
    // Violation Types
    Route::get('/violations', [ViolationController::class, 'index']);
    Route::get('/violations/{id}', [ViolationController::class, 'show']);
    Route::post('/violations', [ViolationController::class, 'store']);
    Route::put('/violations/{id}', [ViolationController::class, 'update']);
    Route::delete('/violations/{id}', [ViolationController::class, 'destroy']);
    
    // Users (Admin only - add middleware if needed)
    Route::get('/users', [UserController::class, 'index']);
    Route::get('/users/{id}', [UserController::class, 'show']);
    Route::post('/users', [UserController::class, 'store']);
    Route::put('/users/{id}', [UserController::class, 'update']);
    Route::delete('/users/{id}', [UserController::class, 'destroy']);
    Route::put('/users/{id}/toggle-status', [UserController::class, 'toggleStatus']);
    Route::post('/users/{id}/reset-password', [UserController::class, 'resetPassword']);
    
    // Attendance
    Route::get('/attendance', [AttendanceController::class, 'index']);
    Route::get('/attendance/{id}', [AttendanceController::class, 'show']);
    Route::get('/attendance/enforcer/{enforcerId}', [AttendanceController::class, 'getByEnforcer']);
    Route::get('/my-attendance', [AttendanceController::class, 'getMyAttendance']);
    Route::get('/my-attendance-history', [AttendanceController::class, 'getMyAttendanceHistory']);
    Route::get('/today-attendance', [AttendanceController::class, 'getTodayAttendance']);
    Route::post('/attendance/time-in', [AttendanceController::class, 'timeIn']);
    Route::post('/attendance/time-out', [AttendanceController::class, 'timeOut']);
    Route::get('/attendance/statistics', [AttendanceController::class, 'statistics']);

    // Attendance routes - add aliases for Expo
    Route::get('/attendance/today', [AttendanceController::class, 'getTodayAttendance']);  // Alias for Expo
    Route::get('/attendance/my-history', [AttendanceController::class, 'getMyAttendanceHistory']);  // Alias for Expo
        
    // Reports
    Route::get('/reports/today', [ReportController::class, 'todayReport']);
    Route::get('/reports/weekly', [ReportController::class, 'weeklyReport']);
    Route::get('/reports/export', [ReportController::class, 'exportReport']);
});