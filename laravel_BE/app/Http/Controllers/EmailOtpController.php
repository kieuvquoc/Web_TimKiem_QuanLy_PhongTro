<?php

namespace App\Http\Controllers;

use App\Http\Requests\EmailOtpSendOtpRequest;
use App\Http\Requests\EmailOtpVerifyOtpRequest;
use App\Mail\SendMailQuenMK;
use App\Mail\SendMailXacThucEmail;
use App\Models\EmailOtp;
use App\Models\NguoiOPhong;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class EmailOtpController
{
    public function sendOtp(EmailOtpSendOtpRequest $request): JsonResponse
    {
        $user = User::where('email', $request->email)->first();

        if ($request->muc_dich === 'DANG_KY') {
            $dangChoXacThucEmail = $user->trang_thai === 'CHO_XAC_THUC'
                && self::dangChoXacThucEmail($user);

            if (! $dangChoXacThucEmail) {
                return response()->json([
                    'status' => 0,
                    'message' => 'Email này đã được xác thực trước đó.',
                ], 400);
            }
        }

        $devOtp = self::taoVaGuiOtpChoNguoiDung($user, $request->muc_dich, (string) $request->ip());

        $response = [
            'status' => 1,
            'message' => $devOtp
                ? 'Gửi mail thất bại nhưng mã đã được lưu: '.$devOtp.' (Chỉ dùng cho môi trường Test/Dev)'
                : 'Mã xác nhận đã được gửi đến email của bạn.',
        ];

        if ($devOtp) {
            $response['otp_code_dev'] = $devOtp;
        }

        return response()->json($response, 200);
    }

    public function verifyOtp(EmailOtpVerifyOtpRequest $request): JsonResponse
    {
        $user = User::where('email', $request->email)->first();

        // OTP verification must never be a back door for reopening an account
        // that an administrator locked or removed.
        if ($request->muc_dich === 'DANG_KY' && $user && in_array($user->trang_thai, ['BI_KHOA', 'DA_XOA'], true)) {
            return response()->json([
                'status' => 0,
                'code' => $user->trang_thai === 'BI_KHOA' ? 'ACCOUNT_LOCKED' : 'ACCOUNT_DELETED',
                'ly_do_khoa' => $user->trang_thai === 'BI_KHOA' ? $user->ly_do_khoa : null,
                'message' => $user->trang_thai === 'BI_KHOA'
                    ? 'Tài khoản đang bị khóa.'
                    : 'Tài khoản đã bị xóa.',
            ], 403);
        }

        $otpRecord = EmailOtp::where('user_id', $user->id)
            ->where('muc_dich', $request->muc_dich)
            ->whereNull('da_dung_luc')
            ->where('het_han_luc', '>', now())
            ->orderBy('id', 'desc')
            ->first();

        if (! $otpRecord) {
            return response()->json([
                'status' => 0,
                'message' => 'Mã OTP đã hết hạn hoặc không tồn tại',
            ], 400);
        }

        if ($otpRecord->so_lan_nhap_sai >= 5) {
            return response()->json([
                'status' => 0,
                'message' => 'Mã OTP đã bị khóa do nhập sai quá nhiều lần. Vui lòng gửi lại mã mới.',
            ], 400);
        }

        if (! Hash::check($request->otp, $otpRecord->ma_xac_nhan_hash)) {
            $otpRecord->increment('so_lan_nhap_sai');

            return response()->json([
                'status' => 0,
                'message' => 'Mã OTP không chính xác',
            ], 400);
        }

        $otpRecord->update([
            'da_dung_luc' => now(),
        ]);

        if ($request->muc_dich === 'DANG_KY') {
            if ($user->trang_thai === 'CHO_XAC_THUC') {
                $user->trang_thai = $user->vai_tro === 'CHU_TRO' ? 'CHO_XAC_THUC' : 'HOAT_DONG';
                $user->save();
            }

            // Tự động liên kết các bản ghi người ở phòng trước đó khớp SĐT hoặc Email của tài khoản mới xác thực
            $phone = trim((string) $user->so_dien_thoai);
            $email = strtolower(trim((string) $user->email));
            if ($phone !== '' || $email !== '') {
                NguoiOPhong::whereNull('khach_hang_id')
                    ->where(function ($query) use ($phone, $email) {
                        if ($phone !== '') {
                            $query->orWhere('so_dien_thoai', $phone);
                        }
                        if ($email !== '') {
                            $query->orWhereRaw('LOWER(email) = ?', [$email]);
                        }
                    })
                    ->update(['khach_hang_id' => $user->id]);
            }
        }

        return response()->json([
            'status' => 1,
            'message' => $request->muc_dich === 'DANG_KY'
                ? 'Xác thực email thành công! Bạn có thể đăng nhập ngay bây giờ.'
                : 'Xác nhận mã OTP thành công',
        ], 200);
    }

    /**
     * Kiểm tra xem người dùng đã bắt đầu xác thực email đăng ký
     * và chưa sử dụng bất kỳ mã OTP DANG_KY nào hay chưa.
     */
    public static function dangChoXacThucEmail(User $user): bool
    {
        $hasRegisterOtp = EmailOtp::where('user_id', $user->id)
            ->where('muc_dich', 'DANG_KY')
            ->exists();

        if (! $hasRegisterOtp) {
            return false;
        }

        return ! EmailOtp::where('user_id', $user->id)
            ->where('muc_dich', 'DANG_KY')
            ->whereNotNull('da_dung_luc')
            ->exists();
    }

    /**
     * Tạo, lưu và gửi email mã OTP 6 chữ số cho người dùng theo mục đích.
     * Chỉ trả về mã OTP thô khi gửi mail thất bại (dùng cho môi trường dev/test).
     */
    public static function taoVaGuiOtpChoNguoiDung(User $user, string $mucDich, string $ip): ?string
    {
        $otpCode = (string) rand(100000, 999999);

        EmailOtp::where('user_id', $user->id)
            ->where('muc_dich', $mucDich)
            ->whereNull('da_dung_luc')
            ->update(['het_han_luc' => now()]);

        EmailOtp::create([
            'user_id' => $user->id,
            'ma_xac_nhan_hash' => Hash::make($otpCode),
            'muc_dich' => $mucDich,
            'ip_tao' => $ip,
            'het_han_luc' => now()->addMinutes(15),
            'so_lan_nhap_sai' => 0,
        ]);

        $mailData = [
            'ho_va_ten' => $user->ho_ten,
            'ma_bi_mat' => $otpCode,
        ];

        try {
            $mailable = $mucDich === 'DANG_KY'
                ? new SendMailXacThucEmail($mailData)
                : new SendMailQuenMK('emails.quenMatKhau', $mailData);

            Mail::to($user->email)->send($mailable);

            return null;
        } catch (\Exception $e) {
            Log::error("Lỗi gửi mail OTP ({$mucDich}): ".$e->getMessage());

            return $otpCode;
        }
    }
}
