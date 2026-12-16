import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import "./DatLichHenXemPhong.css";

const formatLocalDate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const formatLocalTime = (date) =>
  `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

export default function DatLichHenXemPhong() {
  const location = useLocation();
  const navigate = useNavigate();
  const roomDetails = location.state?.roomDetails;
  const linkedRooms = Array.isArray(roomDetails?.phong_tros) ? roomDetails.phong_tros : [];

  const userStr = localStorage.getItem("user");
  const currentUser = userStr ? JSON.parse(userStr) : null;
  const token = localStorage.getItem("token");
  const [selectedRoomId, setSelectedRoomId] = useState(() => {
    const roomId = roomDetails?.phong_tro_id || (linkedRooms.length === 1 ? linkedRooms[0].id : "");
    return roomId ? String(roomId) : "";
  });
  const bookingRoomId = roomDetails?.phong_tro_id || selectedRoomId ||
    (linkedRooms.length === 1 ? linkedRooms[0].id : null);

  // Prefill details from localStorage and state
  const [hoTen] = useState(currentUser?.ho_ten || "");
  const [soDienThoai] = useState(currentUser?.so_dien_thoai || "");
  const [email] = useState(currentUser?.email || "");

  // Form inputs
  const [ngayHen, setNgayHen] = useState("");
  const [gioHen, setGioHen] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [soNguoi, setSoNguoi] = useState(1);
  const [hinhThucLienHe, setHinhThucLienHe] = useState("Gọi điện thoại");
  const [loiNhan, setLoiNhan] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // Active stay warning state
  const [activeStays, setActiveStays] = useState([]);
  const [hanhDongThue, setHanhDongThue] = useState(""); // "THUE_THEM" | "CHUYEN_DI"
  const [ngayDuKienTraPhong, setNgayDuKienTraPhong] = useState("");

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  const minimumAppointment = new Date(nowMs + 60000);
  if (minimumAppointment.getSeconds() || minimumAppointment.getMilliseconds()) {
    minimumAppointment.setMinutes(minimumAppointment.getMinutes() + 1);
  }
  minimumAppointment.setSeconds(0, 0);
  const minimumAppointmentDate = formatLocalDate(minimumAppointment);
  const minimumAppointmentTime = formatLocalTime(minimumAppointment);

  useEffect(() => {
    if (!token) return;
    axios
      .get("http://127.0.0.1:8000/api/lich-hen-xem-phong/check-current-stay", {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (res.data?.status === 1 && res.data?.has_active_stay) {
          setActiveStays(res.data.active_stays || []);
        }
      })
      .catch(() => {});
  }, [token]);

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!roomDetails) {
      setError("Không tìm thấy thông tin phòng trọ cần đặt lịch.");
      return;
    }

    if (linkedRooms.length > 1 && !bookingRoomId) {
      setError("Vui lòng chọn chính xác phòng muốn xem.");
      return;
    }

    if (!ngayHen || !gioHen) {
      setError("Vui lòng chọn ngày và giờ hẹn xem phòng.");
      return;
    }

    // Combine date and time
    const thoiGianHen = `${ngayHen} ${gioHen}:00`;
    const selectedAppointment = new Date(`${ngayHen}T${gioHen}:00`);

    if (selectedAppointment.getTime() < Date.now() + 60000) {
      setError("Thời gian hẹn phải sau thời điểm hiện tại ít nhất 1 phút.");
      return;
    }

    if (activeStays.length > 0 && !hanhDongThue) {
      setError("Vui lòng xác nhận bạn đang thuê thêm phòng hay chuẩn bị chuyển đi.");
      return;
    }

    if (activeStays.length > 0 && hanhDongThue === "CHUYEN_DI" && !ngayDuKienTraPhong) {
      setError("Vui lòng chọn ngày dự kiến trả phòng hiện tại.");
      return;
    }

    setLoading(true);

    const payload = {
      tin_dang_id: roomDetails.id,
      phong_tro_id: bookingRoomId || null,
      thoi_gian_hen: thoiGianHen,
      loi_nhan: `Số người đi: ${soNguoi}. Hình thức liên hệ: ${hinhThucLienHe}. Lời nhắn: ${loiNhan}`,
      ...(activeStays.length > 0 ? {
        hanh_dong_thue: hanhDongThue,
        nguoi_o_phong_id: activeStays[0]?.id || null,
        ...(hanhDongThue === "CHUYEN_DI" ? { ngay_du_kien_tra_phong: ngayDuKienTraPhong } : {}),
      } : {}),
    };

    try {
      const res = await axios.post("http://127.0.0.1:8000/api/lich-hen-xem-phong", payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.status === 1) {
        setSuccess("Gửi yêu cầu đặt lịch hẹn xem phòng thành công!");
        setTimeout(() => {
          navigate("/khach-hang/quan-ly-thong-tin-khach-hang");
        }, 1500);
      } else {
        setError(res.data.message || "Đặt lịch thất bại.");
      }
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
      } else {
        setError("Đã xảy ra lỗi khi kết nối máy chủ.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="appointment-page">
      <div className="appointment-card">
        <div className="appointment-header">
          <div className="appointment-title">
            <div className="appointment-icon">
              <i className="bx bx-calendar-check"></i>
            </div>
            <div>
              <h5>Đặt lịch hẹn xem phòng</h5>
              <p>Điền thông tin để chủ trọ xác nhận thời gian xem phòng phù hợp.</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleBookingSubmit} className="appointment-body">
          {error && <div className="alert alert-danger py-2">{error}</div>}
          {success && <div className="alert alert-success py-2">{success}</div>}

          {linkedRooms.length > 1 && !roomDetails?.phong_tro_id && (
            <div className="mb-4">
              <label className="form-label fw-medium">
                Chọn phòng muốn xem <span className="text-danger">*</span>
              </label>
              <select
                className="form-select"
                value={selectedRoomId}
                onChange={(event) => setSelectedRoomId(event.target.value)}
                required
              >
                <option value="">-- Chọn phòng --</option>
                {linkedRooms.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.ten_phong || `Phòng #${room.id}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeStays.length > 0 && (
            <div className="alert alert-warning mb-4">
              <div className="fw-semibold mb-2">
                <i className="bx bx-info-circle me-1"></i>
                Bạn hiện đang thuê phòng{" "}
                <strong>
                  {activeStays[0].ten_phong}
                  {activeStays[0].ten_nha_tro ? ` - ${activeStays[0].ten_nha_tro}` : ""}
                </strong>
                . Bạn đang thuê thêm phòng hay chuẩn bị chuyển đi?
              </div>
              <div className="d-flex flex-column gap-2 mt-2">
                <label className="form-check-label d-flex align-items-center gap-2" style={{ cursor: "pointer" }}>
                  <input
                    type="radio"
                    className="form-check-input mt-0"
                    name="hanhDongThue"
                    value="THUE_THEM"
                    checked={hanhDongThue === "THUE_THEM"}
                    onChange={() => setHanhDongThue("THUE_THEM")}
                  />
                  <span>Thuê thêm phòng (giữ nguyên hợp đồng/phòng hiện tại)</span>
                </label>
                <label className="form-check-label d-flex align-items-center gap-2" style={{ cursor: "pointer" }}>
                  <input
                    type="radio"
                    className="form-check-input mt-0"
                    name="hanhDongThue"
                    value="CHUYEN_DI"
                    checked={hanhDongThue === "CHUYEN_DI"}
                    onChange={() => setHanhDongThue("CHUYEN_DI")}
                  />
                  <span>Chuẩn bị chuyển đi (gửi thông báo dự kiến trả phòng cho chủ trọ hiện tại)</span>
                </label>
              </div>
              {hanhDongThue === "CHUYEN_DI" && (
                <div className="mt-3">
                  <label className="form-label fw-medium mb-1">
                    Ngày dự kiến trả phòng hiện tại <span className="text-danger">*</span>
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    style={{ maxWidth: "240px" }}
                    min={new Date().toISOString().split("T")[0]}
                    value={ngayDuKienTraPhong}
                    onChange={(e) => setNgayDuKienTraPhong(e.target.value)}
                    required
                  />
                  <small className="text-muted d-block mt-1">
                    Chủ trọ hiện tại sẽ nhận được thông báo dự kiến trả phòng vào ngày này (không tiết lộ thông tin phòng mới).
                  </small>
                </div>
              )}
            </div>
          )}

          <div className="row g-4">
            <div className="col-md-8">
              <div className="form-section">
                <div className="section-title">
                  <i className="bx bx-user"></i>
                  <span>Thông tin người đặt lịch (Được lấy tự động)</span>
                </div>

                <div className="mb-3">
                  <label className="form-label">Họ và tên người đặt lịch</label>
                  <input
                    type="text"
                    className="form-control appointment-input"
                    value={hoTen}
                    disabled
                    style={{ backgroundColor: "#f8f9fa" }}
                  />
                </div>

                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label">Số điện thoại</label>
                    <input
                      type="text"
                      className="form-control appointment-input"
                      value={soDienThoai}
                      disabled
                      style={{ backgroundColor: "#f8f9fa" }}
                    />
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-control appointment-input"
                      value={email}
                      disabled
                      style={{ backgroundColor: "#f8f9fa" }}
                    />
                  </div>
                </div>
              </div>

              <div className="form-section mt-4">
                <div className="section-title">
                  <i className="bx bx-home"></i>
                  <span>Thông tin phòng muốn xem</span>
                </div>

                <div className="mb-3">
                  <label className="form-label">Phòng trọ muốn xem</label>
                  <input
                    type="text"
                    className="form-control appointment-input"
                    value={roomDetails?.tieu_de || "Chưa chọn phòng"}
                    disabled
                    style={{ backgroundColor: "#f8f9fa" }}
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Địa chỉ phòng trọ</label>
                  <input
                    type="text"
                    className="form-control appointment-input"
                    value={roomDetails?.dia_chi_chi_tiet || "Chưa có địa chỉ"}
                    disabled
                    style={{ backgroundColor: "#f8f9fa" }}
                  />
                </div>

                <div className="mb-0">
                  <label className="form-label">Lời nhắn / Nội dung cần trao đổi</label>
                  <textarea
                    className="form-control appointment-input"
                    rows="4"
                    placeholder="Ví dụ: Tôi muốn xem phòng vào cuối tuần, cần phòng có máy lạnh..."
                    value={loiNhan}
                    onChange={(e) => setLoiNhan(e.target.value)}
                  ></textarea>
                </div>
              </div>
            </div>

            <div className="col-md-4">
              <div className="appointment-side-box">
                <div className="side-title">
                  <i className="bx bx-time-five"></i>
                  <span>Thời gian hẹn</span>
                </div>

                <div className="mb-3">
                  <label className="form-label text-danger">Ngày hẹn xem phòng *</label>
                  <input
                    type="date"
                    className="form-control appointment-input"
                    min={minimumAppointmentDate}
                    value={ngayHen}
                    onChange={(e) => setNgayHen(e.target.value)}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label text-danger">Giờ hẹn *</label>
                  <input
                    type="time"
                    className="form-control appointment-input"
                    min={ngayHen === minimumAppointmentDate ? minimumAppointmentTime : undefined}
                    value={gioHen}
                    onChange={(e) => setGioHen(e.target.value)}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Số người đi xem</label>
                  <input
                    type="number"
                    className="form-control appointment-input"
                    min="1"
                    value={soNguoi}
                    onChange={(e) => setSoNguoi(e.target.value)}
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Hình thức liên hệ</label>
                  <select
                    className="form-select appointment-input"
                    value={hinhThucLienHe}
                    onChange={(e) => setHinhThucLienHe(e.target.value)}
                  >
                    <option>Gọi điện thoại</option>
                    <option>Nhắn tin Zalo</option>
                    <option>Gửi email</option>
                  </select>
                </div>

                <div className="appointment-note">
                  <i className="bx bx-info-circle"></i>
                  <span>
                    Chủ trọ sẽ nhận thông báo và phản hồi lịch hẹn cho bạn sau khi gửi yêu cầu.
                  </span>
                </div>

                <button
                  type="submit"
                  className="btn appointment-btn w-100 mt-2"
                  disabled={loading}
                >
                  {loading ? "Đang xử lý..." : "Gửi yêu cầu đặt lịch"}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}