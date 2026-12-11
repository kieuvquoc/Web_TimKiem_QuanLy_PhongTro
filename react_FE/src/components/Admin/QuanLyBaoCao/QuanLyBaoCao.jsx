import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import "./QuanLyBaoCao.css";

const API_BASE = "http://127.0.0.1:8000/api";

const REASON_MAP = {
  SAI_THONG_TIN: { label: "Sai thông tin phòng", cls: "warning" },
  PHONG_KHONG_TON_TAI: { label: "Phòng không tồn tại", cls: "danger" },
  LUA_DAO: { label: "Lừa đảo / Thu phí", cls: "danger" },
  SAI_GIA: { label: "Sai giá thuê", cls: "orange" },
  SAI_HINH_ANH: { label: "Hình ảnh không thực tế", cls: "blue" },
  CHU_TRO_KHONG_PHU_HOP: { label: "Chủ trọ không phù hợp", cls: "orange" },
  CHU_TRO_BOM_HEN: { label: "Chủ trọ bom hẹn / Mất liên lạc", cls: "danger" },
  KHAC: { label: "Lý do khác", cls: "blue" },
};

const STATUS_MAP = {
  CHO_XU_LY: { label: "Chờ xử lý", cls: "pending" },
  DA_XU_LY: { label: "Đã xử lý", cls: "done" },
  TU_CHOI: { label: "Từ chối", cls: "rejected" },
};

export default function QuanLyBaoCao() {
  const token = localStorage.getItem("token");

  const [reports, setReports] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [loading, setLoading] = useState(() => Boolean(token));
  const [submitting, setSubmitting] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [adminNote, setAdminNote] = useState("");
  const [hideListing, setHideListing] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });

  const loadReports = useCallback(() => {
    if (!token) return;
    setLoading(true);
    axios
      .get(`${API_BASE}/admin/bao-cao-vi-pham`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (res.data.status === 1 && Array.isArray(res.data.data)) {
          setReports(res.data.data);
        }
      })
      .catch((err) => {
        console.error("Lỗi tải danh sách báo cáo:", err);
        setNotice({
          type: "danger",
          text: "Không thể tải danh sách báo cáo vi phạm từ máy chủ.",
        });
      })
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let mounted = true;
    axios
      .get(`${API_BASE}/admin/bao-cao-vi-pham`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (mounted && res.data.status === 1 && Array.isArray(res.data.data)) {
          setReports(res.data.data);
        }
      })
      .catch((err) => {
        console.error("Lỗi tải danh sách báo cáo:", err);
        if (mounted) {
          setNotice({
            type: "danger",
            text: "Không thể tải danh sách báo cáo vi phạm từ máy chủ.",
          });
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [token]);

  const filteredReports = reports.filter((item) => {
    if (selectedStatus !== "ALL" && item.trang_thai !== selectedStatus) {
      return false;
    }

    if (selectedDate && item.tao_luc) {
      const itemDate = new Date(item.tao_luc).toISOString().slice(0, 10);
      if (itemDate !== selectedDate) return false;
    }

    const q = searchText.trim().toLowerCase();
    if (!q) return true;

    const title = (item.tin_dang?.tieu_de || "").toLowerCase();
    const addr = (item.tin_dang?.dia_chi_chi_tiet || "").toLowerCase();
    const ownerName = (item.tin_dang?.chu_tro?.ho_ten || "").toLowerCase();
    const ownerPhone = (item.tin_dang?.chu_tro?.so_dien_thoai || "").toLowerCase();
    const reporterName = (item.nguoi_bao_cao?.ho_ten || "").toLowerCase();
    const reporterPhone = (item.nguoi_bao_cao?.so_dien_thoai || "").toLowerCase();

    return (
      String(item.tin_dang_id).includes(q) ||
      title.includes(q) ||
      addr.includes(q) ||
      ownerName.includes(q) ||
      ownerPhone.includes(q) ||
      reporterName.includes(q) ||
      reporterPhone.includes(q)
    );
  });

  const handleOpenDetail = (rep) => {
    setSelectedReport(rep);
    setAdminNote(rep.ghi_chu_admin || "");
    setHideListing(false);
    setNotice({ type: "", text: "" });
  };

  const handleUpdateStatus = async (reportId, status, customNote = null, shouldHide = false) => {
    if (!token) return;
    setSubmitting(true);
    setNotice({ type: "", text: "" });

    try {
      const res = await axios.post(
        `${API_BASE}/admin/bao-cao-vi-pham/update-status`,
        {
          id: reportId,
          trang_thai: status,
          ghi_chu_admin: customNote !== null ? customNote : adminNote,
          an_tin_dang: status === "DA_XU_LY" ? shouldHide : false,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.data.status === 1) {
        const updated = res.data.data;
        setReports((prev) =>
          prev.map((r) => (Number(r.id) === Number(reportId) ? updated : r))
        );
        if (selectedReport && Number(selectedReport.id) === Number(reportId)) {
          setSelectedReport(updated);
        }
        setNotice({
          type: "success",
          text:
            status === "DA_XU_LY"
              ? `Đã xác nhận xử lý báo cáo #${reportId}${shouldHide ? " và ẩn tin đăng vi phạm" : ""}.`
              : `Đã từ chối báo cáo #${reportId}.`,
        });
      } else {
        setNotice({
          type: "danger",
          text: res.data.message || "Cập nhật báo cáo thất bại.",
        });
      }
    } catch (err) {
      setNotice({
        type: "danger",
        text: err.response?.data?.message || "Đã xảy ra lỗi khi xử lý báo cáo.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const totalCount = reports.length;
  const pendingCount = reports.filter((r) => r.trang_thai === "CHO_XU_LY").length;
  const resolvedCount = reports.filter((r) => r.trang_thai === "DA_XU_LY").length;
  const rejectedCount = reports.filter((r) => r.trang_thai === "TU_CHOI").length;

  return (
    <div className="admin-report-page">
      <div className="admin-report-container">
        <div className="report-manage-header">
          <div>
            <div className="report-breadcrumb">
              <span>Quản lý</span>
              <i className="fa-solid fa-chevron-right"></i>
              <b>Quản lý báo cáo vi phạm</b>
            </div>

            <h2>Quản lý báo cáo vi phạm</h2>
            <p>
              Theo dõi, kiểm duyệt và xử lý các báo cáo vi phạm gắn với lịch hẹn xem phòng thực tế.
            </p>
          </div>

          <div className="report-manage-icon">
            <i className="fa-solid fa-flag"></i>
          </div>
        </div>

        <div className="report-stat-grid">
          <div className="report-stat-card">
            <div className="stat-icon red">
              <i className="fa-solid fa-flag"></i>
            </div>
            <div>
              <h4>{totalCount}</h4>
              <p>Tổng báo cáo</p>
            </div>
          </div>

          <div className="report-stat-card">
            <div className="stat-icon yellow">
              <i className="fa-solid fa-clock"></i>
            </div>
            <div>
              <h4>{pendingCount}</h4>
              <p>Chờ xử lý</p>
            </div>
          </div>

          <div className="report-stat-card">
            <div className="stat-icon green">
              <i className="fa-solid fa-circle-check"></i>
            </div>
            <div>
              <h4>{resolvedCount}</h4>
              <p>Đã xử lý</p>
            </div>
          </div>

          <div className="report-stat-card">
            <div className="stat-icon blue">
              <i className="fa-solid fa-ban"></i>
            </div>
            <div>
              <h4>{rejectedCount}</h4>
              <p>Đã từ chối</p>
            </div>
          </div>
        </div>

        {notice.text && (
          <div className={`alert alert-${notice.type || "info"} py-2 px-3 small mb-3`}>
            {notice.text}
          </div>
        )}

        <div className="report-filter-box">
          <div className="filter-title">
            <i className="fa-solid fa-filter"></i>
            <span>Bộ lọc tìm kiếm</span>
          </div>

          <div className="row g-3">
            <div className="col-lg-5">
              <div className="search-input-wrap">
                <i className="fa-solid fa-magnifying-glass"></i>
                <input
                  type="text"
                  className="form-control report-search-input"
                  placeholder="Tìm mã tin, tên trọ, chủ trọ, khách hàng, SĐT..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                />
              </div>
            </div>

            <div className="col-lg-3">
              <input
                type="date"
                className="form-control report-search-input"
                title="Ngày báo cáo"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>

            <div className="col-lg-2">
              <select
                className="form-select report-search-input"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="CHO_XU_LY">Chờ xử lý</option>
                <option value="DA_XU_LY">Đã xử lý</option>
                <option value="TU_CHOI">Từ chối</option>
              </select>
            </div>

            <div className="col-lg-2">
              <button
                type="button"
                className="report-search-btn"
                onClick={() => {
                  setSearchText("");
                  setSelectedDate("");
                  setSelectedStatus("ALL");
                  loadReports();
                }}
              >
                <i className="fa-solid fa-rotate-right"></i>
                Làm mới
              </button>
            </div>
          </div>
        </div>

        {selectedReport && (
          <div className="card border-0 shadow-sm mb-4 p-4 rounded-4">
            <div className="d-flex justify-content-between align-items-start mb-3">
              <div>
                <h5 className="fw-bold mb-1">
                  Chi tiết báo cáo #{selectedReport.id} — [Mã tin: {selectedReport.tin_dang_id}]{" "}
                  {selectedReport.tin_dang?.tieu_de}
                </h5>
                <div className="small text-muted">
                  Lịch hẹn #{selectedReport.lich_hen_id || "N/A"}{" "}
                  {selectedReport.lich_hen?.thoi_gian_hen
                    ? `(${new Date(selectedReport.lich_hen.thoi_gian_hen).toLocaleString("vi-VN")})`
                    : ""}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => setSelectedReport(null)}
              >
                Đóng
              </button>
            </div>

            <div className="row g-3 small mb-3">
              <div className="col-md-4">
                <strong>Người báo cáo:</strong> {selectedReport.nguoi_bao_cao?.ho_ten || "N/A"} (
                {selectedReport.nguoi_bao_cao?.so_dien_thoai || selectedReport.nguoi_bao_cao?.email})
              </div>
              <div className="col-md-4">
                <strong>Chủ trọ:</strong> {selectedReport.tin_dang?.chu_tro?.ho_ten || "N/A"} (
                {selectedReport.tin_dang?.chu_tro?.so_dien_thoai || "Chưa có SĐT"})
              </div>
              <div className="col-md-4">
                <strong>Trạng thái tin đăng:</strong>{" "}
                <span className="badge bg-light text-dark border">
                  {selectedReport.tin_dang?.trang_thai || "N/A"}
                </span>
              </div>
            </div>

            <div className="p-3 bg-light rounded mb-3 small">
              <div className="fw-bold text-danger mb-1">
                Lý do: {REASON_MAP[selectedReport.ly_do]?.label || selectedReport.ly_do}
              </div>
              <div>{selectedReport.mo_ta || "Không có mô tả thêm."}</div>
            </div>

            <div className="mb-3">
              <label className="form-label small fw-bold">Ghi chú xử lý của Admin</label>
              <textarea
                rows="3"
                className="form-control form-control-sm"
                placeholder="Nhập kết quả xác minh hoặc phản hồi cho người báo cáo..."
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
              />
            </div>

            {selectedReport.trang_thai === "CHO_XU_LY" && (
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div className="form-check">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="hideListingCheckbox"
                    checked={hideListing}
                    onChange={(e) => setHideListing(e.target.checked)}
                  />
                  <label className="form-check-label small fw-semibold text-danger" htmlFor="hideListingCheckbox">
                    Đồng thời ẩn tin đăng vi phạm này (chuyển sang AN_HIEN_THI)
                  </label>
                </div>

                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm"
                    disabled={submitting}
                    onClick={() => handleUpdateStatus(selectedReport.id, "TU_CHOI", adminNote, false)}
                  >
                    <i className="fa-solid fa-xmark me-1"></i>
                    Từ chối báo cáo
                  </button>
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    disabled={submitting}
                    onClick={() => handleUpdateStatus(selectedReport.id, "DA_XU_LY", adminNote, hideListing)}
                  >
                    <i className="fa-solid fa-check me-1"></i>
                    Xác nhận đã xử lý
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="report-table-card">
          <div className="report-table-header">
            <div>
              <h5>Danh sách báo cáo vi phạm</h5>
              <p>Hiển thị {filteredReports.length} / {reports.length} báo cáo trong hệ thống</p>
            </div>
          </div>

          <div className="report-table-responsive">
            <table className="table admin-report-table align-middle">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Thông tin tin đăng</th>
                  <th>Chủ trọ & SĐT</th>
                  <th>Khách báo cáo</th>
                  <th>Loại vi phạm</th>
                  <th>Ngày báo cáo</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="8" className="text-center py-4 text-muted">
                      Đang tải danh sách báo cáo...
                    </td>
                  </tr>
                ) : filteredReports.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center py-4 text-muted">
                      Không có báo cáo vi phạm nào phù hợp.
                    </td>
                  </tr>
                ) : (
                  filteredReports.map((item, idx) => {
                    const reasonInfo = REASON_MAP[item.ly_do] || {
                      label: item.ly_do,
                      cls: "blue",
                    };
                    const statusInfo = STATUS_MAP[item.trang_thai] || {
                      label: item.trang_thai,
                      cls: "pending",
                    };

                    return (
                      <tr key={item.id}>
                        <td>
                          <span className="table-index">{idx + 1}</span>
                        </td>

                        <td>
                          <div className="room-info-cell">
                            <div className="room-mini-icon">
                              <i className="fa-solid fa-house"></i>
                            </div>

                            <div>
                              <h6>
                                [Mã: {item.tin_dang_id}] {item.tin_dang?.tieu_de || "Tin đăng"}
                              </h6>
                              <p>
                                <i className="fa-solid fa-location-dot"></i>
                                {item.tin_dang?.dia_chi_chi_tiet || "Chưa có địa chỉ"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td>
                          <div className="owner-cell">
                            <b>{item.tin_dang?.chu_tro?.ho_ten || "Chủ trọ"}</b>
                            <span>{item.tin_dang?.chu_tro?.so_dien_thoai || "Chưa có SĐT"}</span>
                          </div>
                        </td>

                        <td>
                          <div className="tenant-cell">
                            <i className="fa-solid fa-user"></i>
                            <span>{item.nguoi_bao_cao?.ho_ten || "Khách hàng"}</span>
                          </div>
                        </td>

                        <td>
                          <span className={`violation-badge ${reasonInfo.cls}`}>
                            {reasonInfo.label}
                          </span>
                        </td>

                        <td>
                          <span className="date-cell">
                            {item.tao_luc
                              ? new Date(item.tao_luc).toLocaleDateString("vi-VN")
                              : ""}
                          </span>
                        </td>

                        <td>
                          <span className={`status-badge ${statusInfo.cls}`}>
                            {statusInfo.label}
                          </span>
                        </td>

                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="table-action-btn view"
                              title="Xem chi tiết & xử lý"
                              onClick={() => handleOpenDetail(item)}
                            >
                              <i className="fa-solid fa-eye"></i>
                            </button>

                            {item.trang_thai === "CHO_XU_LY" && (
                              <>
                                <button
                                  type="button"
                                  className="table-action-btn approve"
                                  title="Đánh dấu đã xử lý"
                                  disabled={submitting}
                                  onClick={() => {
                                    const note = window.prompt("Ghi chú xử lý (có thể để trống):", "");
                                    if (note !== null) {
                                      handleUpdateStatus(item.id, "DA_XU_LY", note, false);
                                    }
                                  }}
                                >
                                  <i className="fa-solid fa-check"></i>
                                </button>

                                <button
                                  type="button"
                                  className="table-action-btn reject"
                                  title="Từ chối báo cáo"
                                  disabled={submitting}
                                  onClick={() => {
                                    const note = window.prompt("Lý do từ chối báo cáo:");
                                    if (note !== null) {
                                      handleUpdateStatus(item.id, "TU_CHOI", note, false);
                                    }
                                  }}
                                >
                                  <i className="fa-solid fa-xmark"></i>
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
