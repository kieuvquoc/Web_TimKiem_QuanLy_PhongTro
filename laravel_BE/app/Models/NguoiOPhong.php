<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NguoiOPhong extends Model
{
    protected $table = 'nguoi_o_phong';

    public $timestamps = false;

    protected $fillable = [
        'phong_tro_id',
        'khach_hang_id',
        'ho_ten',
        'so_dien_thoai',
        'email',
        'gioi_tinh',
        'ngay_vao',
        'ngay_roi',
        'trang_thai',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'ngay_vao' => 'date',
            'ngay_roi' => 'date',
            'tao_luc' => 'datetime',
            'cap_nhat_luc' => 'datetime',
        ];
    }

    /**
     * Match tenant records linked to the customer directly or via unlinked phone/email.
     *
     * @param  Builder<NguoiOPhong>  $query
     * @return Builder<NguoiOPhong>
     */
    public function scopeForCustomer(Builder $query, User $user): Builder
    {
        $phone = trim((string) $user->so_dien_thoai);
        $email = strtolower(trim((string) $user->email));

        return $query->where(function (Builder $q) use ($user, $phone, $email) {
            $q->where('khach_hang_id', $user->id);

            if ($phone !== '' || $email !== '') {
                $q->orWhere(function (Builder $sub) use ($phone, $email) {
                    $sub->whereNull('khach_hang_id')
                        ->where(function (Builder $contact) use ($phone, $email) {
                            if ($phone !== '') {
                                $contact->orWhere('so_dien_thoai', $phone);
                            }
                            if ($email !== '') {
                                $contact->orWhereRaw('LOWER(email) = ?', [$email]);
                            }
                        });
                });
            }
        });
    }

    /**
     * @return BelongsTo<PhongTro, $this>
     */
    public function phongTro(): BelongsTo
    {
        return $this->belongsTo(PhongTro::class, 'phong_tro_id', 'id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function khachHang(): BelongsTo
    {
        return $this->belongsTo(User::class, 'khach_hang_id', 'id');
    }
}
