import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import "./DangKy.css";

export default function XacThucEmail() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialEmail = location.state?.email || "";

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email) {
      setError("Vui lòng nhập địa chỉ email đã đăng ký.");
      return;
    }

    if (!otp || otp.trim().length !== 6) {
      setError("Vui lòng nhập đầy đủ mã xác nhận gồm 6 chữ số.");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post("http://127.0.0.1:8000/api/email-otp/verify-otp", {
        email: email.trim(),
        otp: otp.trim(),
        muc_dich: "DANG_KY",
      });

      if (response.data.status === 1) {
        setSuccess((response.data.message || "Xác thực email thành công!") + " Đang chuyển hướng đến trang đăng nhập...");
        setTimeout(() => {
          navigate("/dang-nhap");
        }, 1500);
      } else {
        setError(response.data.message || "Xác thực email thất bại.");
      }
    } catch (err) {
      if (err.response && err.response.data) {
        const resData = err.response.data;
        if (resData.errors) {
          const firstErrorKey = Object.keys(resData.errors)[0];
          setError(resData.errors[firstErrorKey][0]);
        } else {
          setError(resData.message || "Mã xác nhận không hợp lệ hoặc đã hết hạn.");
        }
      } else {
        setError("Đã xảy ra lỗi khi kết nối đến máy chủ.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!email) {
      setError("Vui lòng nhập email để gửi lại mã xác nhận.");
      return;
    }

    setResending(true);
    setError("");
    setSuccess("");

    try {
      const response = await axios.post("http://127.0.0.1:8000/api/email-otp/send-otp", {
        email: email.trim(),
        muc_dich: "DANG_KY",
      });

      if (response.data.status === 1) {
        setSuccess(response.data.message || "Mã xác nhận mới đã được gửi đến email của bạn.");
      } else {
        setError(response.data.message || "Không thể gửi lại mã xác nhận.");
      }
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
      } else {
        setError("Đã xảy ra lỗi khi gửi lại mã xác nhận.");
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="register-page">
      <button className="btn-back-home" onClick={() => navigate("/")}>
        <i className="bx bx-arrow-back"></i> Quay lại trang chủ
      </button>

      <div className="register-card">
        <div className="register-header">
          <div className="register-icon-box">
            <i className="bx bx-mail-send"></i>
          </div>
          <h3>Xác Thực Email</h3>
          <p>
            Nhập mã xác nhận gồm 6 số đã được gửi đến email{" "}
            {initialEmail ? <strong>{initialEmail}</strong> : "của bạn"} để hoàn tất đăng ký tài khoản.
          </p>
        </div>

        <form onSubmit={handleVerifyOtp}>
          {success && (
            <div className="alert alert-success py-2 text-center" style={{ fontSize: "14px", borderRadius: "8px", marginBottom: "15px" }}>
              {success}
            </div>
          )}
          {error && (
            <div className="alert alert-danger py-2 text-center" style={{ fontSize: "14px", borderRadius: "8px", marginBottom: "15px" }}>
              {error}
            </div>
          )}

          {!initialEmail && (
            <div className="mb-3">
              <label className="form-label-custom">Email đã đăng ký</label>
              <div className="input-group-custom">
                <span className="input-icon"><i className="bx bx-envelope"></i></span>
                <input
                  type="email"
                  className="register-input-field"
                  placeholder="Nhập email bạn đã dùng để đăng ký"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="mb-4">
            <label className="form-label-custom">Mã xác nhận (OTP)</label>
            <div className="input-group-custom">
              <span className="input-icon"><i className="bx bx-hash"></i></span>
              <input
                type="text"
                className="register-input-field"
                placeholder="Nhập mã xác nhận gồm 6 số"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="register-note-box mb-4">
            <i className="bx bx-info-circle"></i>
            <span>
              Mã xác nhận có hiệu lực trong vòng 15 phút. Vui lòng kiểm tra cả hộp thư đến và thư mục Spam.
            </span>
          </div>

          <button type="submit" className="register-submit-btn" disabled={loading}>
            {loading ? "Đang xác thực..." : "Xác nhận email"}
          </button>
        </form>

        <div className="register-footer-text">
          Chưa nhận được mã xác nhận?{" "}
          <button
            type="button"
            onClick={handleResendOtp}
            disabled={resending || !email}
            style={{
              background: "none",
              border: "none",
              color: email ? "#d97706" : "#6c757d",
              padding: 0,
              font: "inherit",
              fontWeight: 600,
              cursor: email ? "pointer" : "not-allowed",
              textDecoration: email ? "underline" : "none",
            }}
          >
            {resending ? "Đang gửi lại..." : "Gửi lại mã xác nhận"}
          </button>
        </div>

        <div className="register-footer-text" style={{ marginTop: "10px" }}>
          <Link to="/dang-ky" className="login-now-link">Quay lại trang đăng ký</Link>
        </div>
      </div>
    </div>
  );
}
