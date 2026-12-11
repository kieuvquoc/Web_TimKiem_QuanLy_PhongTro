import { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import "./BaoCaoViPham.css";

const REASON_LABELS = {
  SAI_THONG_TIN: "Sai thông tin phòng",
  PHONG_KHONG_TON_TAI: "Phòng không tồn tại",
  LUA_DAO: "Lừa đảo / Thu phí bất thường",
  SAI_GIA: "Sai thông tin giá thuê",
  SAI_HINH_ANH: "Hình ảnh không thực tế",
  CHU_TRO_KHONG_PHU_HOP: "Chủ trọ có hành vi không phù hợp",
  CHU_TRO_BOM_HEN: "Chủ trọ không liên lạc được / Bom hẹn",
  KHAC: "Lý do khác",
};

const REPORT_STATUS_LABELS = {
  CHO_XU_LY: { label: "Chờ xử lý", badge: "bg-warning text-dark" },
  DA_XU_LY: { label: "Đã xử lý", badge: "bg-success" },
  TU_CHOI: { label: "Từ chối", badge: "bg-secondary" },
};

const isEligibleForReport = (appt, nowMs) => {
  if (!appt || appt.bao_cao_vi_pham) return false;
  if (appt.trang_thai === "DA_HOAN_THANH") return true;
  if (appt.trang_thai === "DA_CHAP_NHAN" && appt.thoi_gian_hen) {
    const apptTime = new Date(appt.thoi_gian_hen).getTime();
    return nowMs >= apptTime + 24 * 60 * 60 * 1000;
  }
  return false;
};

export default function BaoCaoViPham() {
  const location = useLocation();
  const navigate = useNavigate();
  const passedAppointment = location.state?.appointment || null;
  const defaultReason = location.state?.defaultReason || "";

  const [eligibleAppointments, setEligibleAppointments] = useState([]);
  const [selectedAppointment, setSelectedAppointment] = useState(passedAppointment);
  const [myReports, setMyReports] = useState([]);
  const [lyDo, setLyDo] = useState(defaultReason);
  const [moTa, setMoTa] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const token = localStorage.getItem("token");
  const [loading, setLoading] = useState(false);
  const [loadingInit, setLoadingInit] = useState(() => Boolean(token));

  const loadReportData = useCallback(async () => {
    if (!token) return null;
    const nowMs = Date.now();
    const [apptRes, reportRes] = await Promise.all([
      axios.get("http://127.0.0.1:8000/api/lich-hen-xem-phong", {
        headers: { Authorization: `Bearer ${token}` },
      }),
      axios.get("http://127.0.0.1:8000/api/bao-cao-vi-pham/my-reports", {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ]);

    return { apptRes, reportRes, nowMs };
  }, [token]);

  const applyReportData = useCallback((result) => {
    if (!result) return;
    const { apptRes, reportRes, nowMs } = result;

    if (apptRes.data.status === 1 && Array.isArray(apptRes.data.data)) {
      const eligible = apptRes.data.data.filter((a) => isEligibleForReport(a, nowMs));
      setEligibleAppointments(eligible);

      if (passedAppointment) {
        const fresh = apptRes.data.data.find(
          (a) => Number(a.id) === Number(passedAppointment.id)
        );
        if (fresh) {
          setSelectedAppointment(fresh);
        }
      } else if (eligible.length === 1) {
        setSelectedAppointment(eligible[0]);
        if (eligible[0].trang_thai === "DA_CHAP_NHAN") {
          setLyDo("CHU_TRO_BOM_HEN");
        }
      }
    }

    if (reportRes.data.status === 1 && Array.isArray(reportRes.data.data)) {
      setMyReports(reportRes.data.data);
    }
  }, [passedAppointment]);

  useEffect(() => {
    if (!token) return;
    let mounted = true;
    const nowMs = Date.now();
    Promise.all([
      axios.get("http://127.0.0.1:8000/api/lich-hen-xem-phong", {
        headers: { Authorization: `Bearer ${token}` },
      }),
      axios.get("http://127.0.0.1:8000/api/bao-cao-vi-pham/my-reports", {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ])
      .then(([apptRes, reportRes]) => {
        if (mounted) {
          applyReportData({ apptRes, reportRes, nowMs });
        }
      })
      .catch((err) => {
        console.error("Lỗi tải dữ liệu báo cáo:", err);
      })
      .finally(() => {
        if (mounted) setLoadingInit(false);
      });
    return () => {
      mounted = false;
    };
  }, [token, applyReportData]);

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!selectedAppointment) {
      setError("Không tìm thấy lịch hẹn hợp lệ để báo cáo.");
      return;
    }

    if (!lyDo) {
      setError("Vui lòng chọn lý do báo cáo vi phạm.");
      return;
    }

    if (!moTa.trim()) {
      setError("Vui lòng nhập mô tả chi tiết để ban quản trị xử lý.");
      return;
    }

    setLoading(true);

    try {
      const res = await axios.post(
        "http://127.0.0.1:8000/api/bao-cao-vi-pham",
        {
          lich_hen_id: Number(selectedAppointment.id),
          tin_dang_id: Number(selectedAppointment.tin_dang_id),
          ly_do: lyDo,
          mo_ta: moTa.trim(),
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.data.status === 1) {
        setSuccess("Báo cáo vi phạm đã được gửi lên hệ thống thành công!");
        setLyDo("");
        setMoTa("");
        setSelectedAppointment(null);
        const fresh = await loadReportData();
        applyReportData(fresh);
      } else {
        setError(res.data.message || "Gửi báo cáo vi phạm thất bại.");
      }
    } catch (err) {
      if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError("Có lỗi xảy ra hoặc lịch hẹn này không đủ điều kiện báo cáo.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="report-page">
      <div className="report-container">
        <div className="report-header">
          <div className="report-header-icon">
            <i className="fa-solid fa-flag text-danger"></i>
          </div>

          <div>
            <h2>Lập báo cáo vi phạm tin đăng</h2>
            <p>
              Sau khi hoàn thành lịch hẹn xem phòng (hoặc quá 24h chủ trọ không phản hồi sau giờ hẹn),
              bạn có thể báo cáo tin đăng có dấu hiệu lừa đảo hoặc sai sự thật.
            </p>
          </div>
        </div>

        <div className="report-form-card p-4 bg-white rounded-4 shadow-sm mb-4">
          {error && (
            <div className="alert alert-danger py-2 mb-4" style={{ fontSize: "14px", borderRadius: "8px" }}>
              <i className="fa-solid fa-circle-exclamation me-2"></i>
              {error}
            </div>
          )}

          {success && (
            <div className="alert alert-success py-2 mb-4" style={{ fontSize: "14px", borderRadius: "8px" }}>
              <i className="fa-solid fa-circle-check me-2"></i>
              {success}
            </div>
          )}

          {loadingInit ? (
            <div className="text-center py-4 text-muted">
              <div className="spinner-border spinner-border-sm text-primary me-2"></div>
              Đang kiểm tra lịch hẹn đủ điều kiện báo cáo...
            </div>
          ) : !selectedAppointment ? (
            <div>
              <div className="report-section-title mb-3">
                <i className="fa-solid fa-calendar-check text-primary me-2"></i>
                <span className="fw-bold">Chọn lịch hẹn đã xem phòng để báo cáo</span>
              </div>

              {eligibleAppointments.length === 0 ? (
                <div className="text-center py-4 bg-light rounded border">
                  <i className="fa-solid fa-circle-info text-muted fs-2 mb-2"></i>
                  <p className="mb-2 fw-semibold text-secondary">
                    Hiện chưa có lịch hẹn nào đủ điều kiện báo cáo.
                  </p>
                  <p className="small text-muted mb-3">
                    Chỉ những lịch hẹn đã được chủ trọ xác nhận <b>Đã đến xem</b> hoặc đã duyệt nhưng quá 24 giờ sau giờ hẹn chưa phản hồi mới có thể lập báo cáo.
                  </p>
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    onClick={() => navigate("/khach-hang/quan-ly-thong-tin-khach-hang")}
                  >
                    Quay lại danh sách lịch hẹn
                  </button>
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {eligibleAppointments.map((appt) => (
                    <div
                      key={appt.id}
                      className="p-3 border rounded-3 d-flex justify-content-between align-items-center gap-3"
                    >
                      <div>
                        <div className="fw-bold">
                          [Mã tin: {appt.tin_dang_id}] {appt.tin_dang?.tieu_de || "Tin đăng phòng trọ"}
                        </div>
                        <div className="small text-muted">
                          {appt.tin_dang?.dia_chi_chi_tiet} • Hẹn lúc:{" "}
                          {new Date(appt.thoi_gian_hen).toLocaleString("vi-VN")}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm text-nowrap"
                        onClick={() => {
                          setSelectedAppointment(appt);
                          if (appt.trang_thai === "DA_CHAP_NHAN") {
                            setLyDo("CHU_TRO_BOM_HEN");
                          }
                        }}
                      >
                        <i className="fa-solid fa-flag me-1"></i>
                        Báo cáo tin này
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmitReport}>
              <div className="report-section-title mb-3 d-flex justify-content-between align-items-center">
                <div>
                  <i className="fa-solid fa-house text-primary me-2"></i>
                  <span className="fw-bold">Thông tin tin đăng gắn với lịch hẹn</span>
                </div>
                {!passedAppointment && eligibleAppointments.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => setSelectedAppointment(null)}
                  >
                    Đổi lịch hẹn khác
                  </button>
                )}
              </div>

              <div className="p-3 rounded-3 border bg-light mb-4">
                <div className="row g-2">
                  <div className="col-md-12">
                    <label className="report-label fw-semibold mb-1">Tin đăng bị báo cáo (cố định theo lịch hẹn)</label>
                    <input
                      type="text"
                      className="form-control report-input"
                      value={`[Mã tin: ${selectedAppointment.tin_dang_id}] ${selectedAppointment.tin_dang?.tieu_de || "Phòng trọ"}`}
                      disabled
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="report-label fw-semibold mb-1">Địa chỉ</label>
                    <input
                      type="text"
                      className="form-control report-input"
                      value={selectedAppointment.tin_dang?.dia_chi_chi_tiet || "Đang cập nhật"}
                      disabled
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="report-label fw-semibold mb-1">Mã lịch hẹn</label>
                    <input
                      type="text"
                      className="form-control report-input"
                      value={`#${selectedAppointment.id}`}
                      disabled
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="report-label fw-semibold mb-1">Thời gian hẹn</label>
                    <input
                      type="text"
                      className="form-control report-input"
                      value={
                        selectedAppointment.thoi_gian_hen
                          ? new Date(selectedAppointment.thoi_gian_hen).toLocaleString("vi-VN")
                          : ""
                      }
                      disabled
                    />
                  </div>
                </div>
              </div>

              <div className="report-section-title mb-3">
                <i className="fa-solid fa-file-circle-exclamation text-primary me-2"></i>
                <span className="fw-bold">Nội dung báo cáo</span>
              </div>

              <div className="row g-3 mb-4">
                <div className="col-lg-12">
                  <label className="report-label text-danger fw-semibold mb-1">Loại vi phạm *</label>
                  <select
                    className="form-select report-input report-select-danger"
                    value={lyDo}
                    onChange={(e) => setLyDo(e.target.value)}
                    required
                  >
                    <option value="">-- Chọn lý do vi phạm --</option>
                    {Object.entries(REASON_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-lg-12">
                  <label className="report-label fw-semibold mb-1">Mô tả chi tiết / Bằng chứng *</label>
                  <textarea
                    className="form-control report-input report-textarea"
                    rows="5"
                    placeholder="Nhập mô tả chi tiết tình trạng phòng thực tế, hành vi của chủ trọ hoặc lý do bạn cho rằng tin đăng này vi phạm..."
                    value={moTa}
                    onChange={(e) => setMoTa(e.target.value)}
                    required
                  ></textarea>
                </div>
              </div>

              <div className="report-warning-box p-3 rounded-3 bg-light d-flex align-items-center gap-2 mb-4">
                <i className="fa-solid fa-shield-halved text-warning fs-5"></i>
                <span className="text-secondary" style={{ fontSize: "13px" }}>
                  Hệ thống chỉ tiếp nhận báo cáo từ khách hàng đã hoàn thành lịch hẹn xem phòng thực tế (hoặc quá 24h chủ trọ không phản hồi sau giờ hẹn). Mỗi lịch hẹn chỉ được gửi báo cáo 1 lần.
                </span>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary px-4"
                  onClick={() => navigate("/khach-hang/quan-ly-thong-tin-khach-hang")}
                >
                  Quay lại lịch hẹn
                </button>
                <button
                  type="submit"
                  className="btn btn-danger px-4"
                  disabled={loading}
                >
                  {loading ? "Đang gửi..." : "Gửi báo cáo vi phạm"}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Danh sách báo cáo đã gửi */}
        <div className="report-form-card p-4 bg-white rounded-4 shadow-sm">
          <div className="report-section-title mb-3">
            <i className="fa-solid fa-clock-rotate-left text-primary me-2"></i>
            <span className="fw-bold">Báo cáo vi phạm tôi đã gửi ({myReports.length})</span>
          </div>

          {myReports.length === 0 ? (
            <p className="text-muted small mb-0">Bạn chưa gửi báo cáo vi phạm nào.</p>
          ) : (
            <div className="d-flex flex-column gap-2">
              {myReports.map((rep) => {
                const st = REPORT_STATUS_LABELS[rep.trang_thai] || {
                  label: rep.trang_thai,
                  badge: "bg-secondary",
                };
                return (
                  <div key={rep.id} className="p-3 border rounded-3 bg-light">
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <div>
                        <div className="fw-bold">
                          [Mã tin: {rep.tin_dang_id}] {rep.tin_dang?.tieu_de || "Tin đăng"}
                        </div>
                        <div className="small text-danger fw-semibold">
                          {REASON_LABELS[rep.ly_do] || rep.ly_do}
                        </div>
                      </div>
                      <span className={`badge ${st.badge}`}>{st.label}</span>
                    </div>
                    <p className="small text-secondary mt-2 mb-1">{rep.mo_ta}</p>
                    {rep.ghi_chu_admin && (
                      <div className="small text-primary mt-1">
                        <b>Phản hồi của Admin:</b> {rep.ghi_chu_admin}
                      </div>
                    )}
                    <div className="text-muted" style={{ fontSize: "12px" }}>
                      Gửi lúc: {rep.tao_luc ? new Date(rep.tao_luc).toLocaleString("vi-VN") : ""}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
