<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tin_dang', function (Blueprint $table) {
            $table->boolean('bi_khoa_do_chu_tro')->default(false)->after('trang_thai');
        });

        Schema::create('user_status_history', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id');
            $table->unsignedBigInteger('admin_id');
            $table->string('trang_thai_cu', 30);
            $table->string('trang_thai_moi', 30);
            $table->text('ly_do')->nullable();
            $table->dateTime('tao_luc')->useCurrent();

            $table->foreign('user_id')->references('id')->on('user')->onDelete('restrict');
            $table->foreign('admin_id')->references('id')->on('user')->onDelete('restrict');
            $table->index(['user_id', 'tao_luc']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_status_history');

        Schema::table('tin_dang', function (Blueprint $table) {
            $table->dropColumn('bi_khoa_do_chu_tro');
        });
    }
};
