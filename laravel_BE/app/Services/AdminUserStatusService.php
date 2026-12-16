<?php

namespace App\Services;

use App\Models\LichHenXemPhong;
use App\Models\ThongBao;
use App\Models\TinDang;
use App\Models\User;
use App\Models\UserStatusHistory;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class AdminUserStatusService
{
    /** @param array{trang_thai: string, ly_do_khoa?: ?string} $attributes */
    public function change(User $admin, int $targetId, array $attributes): User
    {
        return DB::transaction(function () use ($admin, $targetId, $attributes): User {
            $target = User::query()->lockForUpdate()->findOrFail($targetId);

            if ($target->id === $admin->id || $target->vai_tro === 'ADMIN') {
                throw new AuthorizationException('Không thể thay đổi trạng thái tài khoản này.');
            }

            if (! in_array($target->vai_tro, ['CHU_TRO', 'KHACH_HANG'], true)) {
                throw new AuthorizationException('Chỉ có thể quản lý tài khoản chủ trọ và khách hàng.');
            }

            $newStatus = $attributes['trang_thai'];
            $reason = trim((string) ($attributes['ly_do_khoa'] ?? ''));

            Validator::make([
                'trang_thai' => $newStatus,
                'ly_do_khoa' => $reason,
            ], [
                'trang_thai' => 'required|in:HOAT_DONG,BI_KHOA,CHO_XAC_THUC,DA_XOA',
                'ly_do_khoa' => 'required_if:trang_thai,BI_KHOA,DA_XOA|nullable|string|max:2000',
            ])->validate();

            $previousStatus = $target->trang_thai;
            $isUnlocking = $previousStatus === 'BI_KHOA'
                && in_array($newStatus, ['HOAT_DONG', 'CHO_XAC_THUC'], true);

            if ($isUnlocking) {
                $statusBeforeLock = UserStatusHistory::query()
                    ->where('user_id', $target->id)
                    ->where('trang_thai_moi', 'BI_KHOA')
                    ->where('trang_thai_cu', '!=', 'BI_KHOA')
                    ->orderByDesc('id')
                    ->value('trang_thai_cu');

                if (in_array($statusBeforeLock, ['HOAT_DONG', 'CHO_XAC_THUC'], true)) {
                    $newStatus = $statusBeforeLock;
                }
            }

            if ($previousStatus === 'DA_XOA') {
                throw new AuthorizationException('Tài khoản DA_XOA không thể được mở khóa hoặc khôi phục qua API trạng thái.');
            }

            $sameReason = $reason === ''
                ? $target->ly_do_khoa === null
                : $target->ly_do_khoa === $reason;

            if ($previousStatus === $newStatus && $sameReason) {
                return $target;
            }

            if ($target->vai_tro === 'CHU_TRO' && in_array($newStatus, ['BI_KHOA', 'DA_XOA'], true)) {
                $this->suspendLandlordListings($target);
                $this->cancelOpenAppointments($target);
            }

            if ($target->vai_tro === 'CHU_TRO' && $isUnlocking) {
                TinDang::query()
                    ->where('chu_tro_id', $target->id)
                    ->where('bi_khoa_do_chu_tro', true)
                    ->update([
                        'trang_thai' => 'CHO_XU_LY',
                        'bi_khoa_do_chu_tro' => false,
                        'cap_nhat_luc' => now(),
                    ]);
            }

            $target->trang_thai = $newStatus;
            $target->ly_do_khoa = in_array($newStatus, ['BI_KHOA', 'DA_XOA'], true) ? $reason : null;
            $target->cap_nhat_luc = now();
            $target->save();
            $target->tokens()->delete();

            UserStatusHistory::create([
                'user_id' => $target->id,
                'admin_id' => $admin->id,
                'trang_thai_cu' => $previousStatus,
                'trang_thai_moi' => $newStatus,
                'ly_do' => $reason !== '' ? $reason : null,
                'tao_luc' => now(),
            ]);

            return $target->fresh();
        });
    }

    private function suspendLandlordListings(User $landlord): void
    {
        TinDang::query()
            ->where('chu_tro_id', $landlord->id)
            ->where('trang_thai', 'HIEN_THI')
            ->update([
                'trang_thai' => 'AN_HIEN_THI',
                'bi_khoa_do_chu_tro' => true,
                'cap_nhat_luc' => now(),
            ]);
    }

    private function cancelOpenAppointments(User $landlord): void
    {
        $appointments = LichHenXemPhong::query()
            ->where('chu_tro_id', $landlord->id)
            ->whereIn('trang_thai', ['CHO_XAC_NHAN', 'DA_CHAP_NHAN'])
            ->where('thoi_gian_hen', '>=', now())
            ->lockForUpdate()
            ->get();

        foreach ($appointments as $appointment) {
            $appointment->update([
                'trang_thai' => 'DA_HUY',
                'ly_do_tu_choi' => 'Lịch hẹn được hệ thống hủy vì tài khoản chủ trọ không còn hoạt động.',
            ]);

            ThongBao::create([
                'user_id' => $appointment->khach_hang_id,
                'tieu_de' => 'Lịch hẹn đã được hủy',
                'noi_dung' => "Lịch hẹn #{$appointment->id} đã được hủy do tài khoản chủ trọ không còn hoạt động.",
                'loai_thong_bao' => 'LICH_HEN',
                'da_doc' => false,
            ]);
        }
    }
}
