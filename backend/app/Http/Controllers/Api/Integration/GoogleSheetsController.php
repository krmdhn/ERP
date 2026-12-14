<?php
namespace App\Http\Controllers\Api\Integration;
use App\Http\Controllers\Controller;
use App\Models\GoogleSheetsSyncLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GoogleSheetsController extends Controller
{
    public function status(): JsonResponse
    {
        $configured = !empty(env('GOOGLE_APPLICATION_CREDENTIALS'));
        $history = GoogleSheetsSyncLog::orderByDesc('started_at')->limit(10)->get()->map(fn($l)=>['id'=>$l->id,'category'=>$l->category,'status'=>$l->status,'message'=>$l->message,'startedAt'=>$l->started_at?->toIso8601String()]);
        return response()->json(['data'=>['configured'=>$configured,'connectedAccount'=>$configured?env('GOOGLE_SHEETS_ACCOUNT'):null,'spreadsheetName'=>$configured?env('GOOGLE_SHEETS_SPREADSHEET_NAME'):null,'lastSyncAt'=>null,'history'=>$history]]);
    }

    public function syncNow(Request $request): JsonResponse
    {
        if (empty(env('GOOGLE_APPLICATION_CREDENTIALS'))) {
            abort(503,'Integrasi Google Sheets belum dikonfigurasi. Set GOOGLE_APPLICATION_CREDENTIALS di .env.');
        }
        $request->validate(['category'=>['required','in:inventory,purchases,sales']]);
        abort(501,'Sinkronisasi Google Sheets akan tersedia setelah job queue dikonfigurasi.');
    }

    public function retry(int $id): JsonResponse
    {
        abort(501,'Retry sinkronisasi akan tersedia setelah job queue dikonfigurasi.');
    }
}
