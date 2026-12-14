<?php
namespace App\Exceptions;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Exceptions\Handler as ExceptionHandler;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Throwable;

class Handler extends ExceptionHandler
{
    protected $dontFlash = ['current_password','password','password_confirmation'];

    public function register(): void
    {
        $this->renderable(function (Throwable $e, $request) {
            if (!$request->expectsJson() && !str_starts_with($request->path(), 'api/')) return;

            if ($e instanceof ValidationException) {
                return response()->json([
                    'message' => 'Data yang dikirim tidak valid.',
                    'errors'  => $e->errors(),
                ], 422);
            }
            if ($e instanceof AuthenticationException) {
                return response()->json(['message' => 'Sesi tidak valid atau telah berakhir.'], 401);
            }
            if ($e instanceof HttpException) {
                $response = response()->json(['message' => $e->getMessage() ?: 'HTTP Error'], $e->getStatusCode());
                // Preserve exception headers (e.g. Retry-After from throttle middleware)
                $response->headers->add($e->getHeaders());
                return $response;
            }
            if ($e instanceof \RuntimeException || $e instanceof \InvalidArgumentException) {
                return response()->json(['message' => $e->getMessage()], 422);
            }
            if (config('app.debug')) {
                return response()->json(['message' => $e->getMessage(), 'trace' => $e->getTraceAsString()], 500);
            }
            return response()->json(['message' => 'Terjadi kesalahan pada server. Coba beberapa saat lagi.'], 500);
        });
    }
}
