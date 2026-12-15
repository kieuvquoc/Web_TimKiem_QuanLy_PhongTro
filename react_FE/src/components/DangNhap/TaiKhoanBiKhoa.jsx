import React from "react";
import { Link } from "react-router-dom";

export default function TaiKhoanBiKhoa() {
  const reason = sessionStorage.getItem("accountLockReason");

  return (
    <main className="container py-5" style={{ maxWidth: 680 }}>
      <section className="card border-0 shadow-sm p-4 p-md-5 text-center">
        <div className="text-danger mb-3"><i className="fa-solid fa-user-lock fa-3x" /></div>
        <h1 className="h3">Tài khoản đang bị khóa</h1>
        <p className="text-secondary">Bạn không thể tiếp tục sử dụng các chức năng cần đăng nhập.</p>
        <div className="alert alert-warning text-start mb-4">
          <strong>Lý do khóa:</strong> {reason || "Không có lý do chi tiết."}
        </div>
        <Link to="/dang-nhap" className="btn btn-primary align-self-center">Quay lại đăng nhập</Link>
      </section>
    </main>
  );
}
