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

        if (! $user
            || $user->trang_thai === 'HOAT_DONG'
            || ($user->vai_tro === 'CHU_TRO' && $user->trang_thai === 'CHO_XAC_THUC')) {
            return $next($request);
        }

        $isLocked = $user->trang_thai === 'BI_KHOA';
        $isDeleted = $user->trang_thai === 'DA_XOA';

        return new JsonResponse([
            'status' => 0,
            'code' => $isLocked ? 'ACCOUNT_LOCKED' : ($isDeleted ? 'ACCOUNT_DELETED' : 'ACCOUNT_NOT_ACTIVE'),
            'message' => $isLocked
                ? 'Tài khoản đã bị khóa.'
                : ($isDeleted ? 'Tài khoản đã bị xóa.' : 'Tài khoản chưa được phép truy cập.'),
            'ly_do_khoa' => $isLocked ? $user->ly_do_khoa : null,
        ], 403);
    }
}
