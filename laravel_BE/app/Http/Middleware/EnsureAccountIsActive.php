<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAccountIsActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && $user->trang_thai !== 'HOAT_DONG') {
            return new JsonResponse([
                'status' => 0,
                'code' => 'ACCOUNT_LOCKED',
                'message' => $user->trang_thai === 'BI_KHOA'
                    ? 'Tài khoản đã bị khóa.'
                    : 'Tài khoản chưa được phép truy cập.',
                'ly_do_khoa' => $user->trang_thai === 'BI_KHOA' ? $user->ly_do_khoa : null,
            ], 403);
        }

        return $next($request);
    }
}
