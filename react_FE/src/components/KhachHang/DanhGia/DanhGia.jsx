import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import "./DanhGia.css";

const formatOptionLabel = (item) => {
  const firstRoom = item.stayed_rooms?.[0];
  if (firstRoom) {
    const house = firstRoom.ten_nha_tro || "Nhà trọ";
    const room = firstRoom.ten_phong || "Phòng trọ";
    return `[${house} - ${room}] ${item.tieu_de}`;
  }
  return item.tieu_de;
};

export default function DanhGia() {
  const [reviews, setReviews] = useState([]);
  const [eligibleListings, setEligibleListings] = useState([]);
  const [selectedTinDangId, setSelectedTinDangId] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");

  const token = localStorage.getItem("token");
  const [loading, setLoading] = useState(() => Boolean(token));

  const reloadData = useCallback(() => {
    if (!token) return;
    setLoading(true);
    Promise.all([
      axios.get("http://127.0.0.1:8000/api/danh-gia/my-reviews", {
        headers: { Authorization: `Bearer ${token}` },
      }),
      axios.get("http://127.0.0.1:8000/api/danh-gia/eligible-listings", {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ])
      .then(([reviewsRes, eligibleRes]) => {
        if (reviewsRes.data.status === 1) {
          setReviews(reviewsRes.data.data);
        }
        if (eligibleRes.data.status === 1) {
          setEligibleListings(eligibleRes.data.data);
        }
      })
      .catch((err) => console.error("Lỗi tải dữ liệu đánh giá:", err))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let mounted = true;
    Promise.all([
      axios.get("http://127.0.0.1:8000/api/danh-gia/my-reviews", {
        headers: { Authorization: `Bearer ${token}` },
      }),
      axios.get("http://127.0.0.1:8000/api/danh-gia/eligible-listings", {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ])
      .then(([reviewsRes, eligibleRes]) => {
        if (!mounted) return;
        if (reviewsRes.data.status === 1) {
          setReviews(reviewsRes.data.data);
        }
        if (eligibleRes.data.status === 1) {
          setEligibleListings(eligibleRes.data.data);
        }
      })
      .catch((err) => console.error("Lỗi tải dữ liệu đánh giá:", err))
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [token]);

  // Submit Review Form
  const handleSubmitReview = (e) => {
    e.preventDefault();
    if (!selectedTinDangId) {
      alert("Vui lòng chọn phòng trọ / nhà trọ đã ở để tiến hành đánh giá.");
      return;
    }

    const payload = {
      tin_dang_id: Number(selectedTinDangId),
      so_sao: rating,
      binh_luan: comment,
    };

    axios
      .post("http://127.0.0.1:8000/api/danh-gia", payload, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (res.data.status === 1) {
          alert("Gửi đánh giá phòng trọ thành công!");
          setSelectedTinDangId("");
          setRating(5);
          setComment("");
          reloadData();
        } else {
          alert(res.data.message || "Gửi đánh giá thất bại.");
        }
      })
      .catch((err) => {
        console.error(err);
        alert(err.response?.data?.message || "Đã xảy ra lỗi khi gửi đánh giá.");
      });
  };

  // Delete Review
  const handleDeleteReview = (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa đánh giá này không?")) return;

    axios
      .delete(`http://127.0.0.1:8000/api/danh-gia/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (res.data.status === 1) {
          alert("Xóa đánh giá thành công!");
          reloadData();
        } else {
          alert(res.data.message || "Xóa đánh giá thất bại.");
        }
      })
      .catch((err) => {
        console.error(err);
        alert("Đã xảy ra lỗi khi xóa đánh giá.");
      });
  };

  // Filter reviews locally
  const filteredReviews = reviews.filter((rev) => {
    if (filterStatus === "ALL") return true;
    if (filterStatus === "HIEN_THI") return rev.trang_thai === "HIEN_THI";
    if (filterStatus === "AN_HIEN_THI") return rev.trang_thai !== "HIEN_THI";
    return true;
  });

  // Calculate statistics
  const totalCount = reviews.length;
  const approvedCount = reviews.filter((r) => r.trang_thai === "HIEN_THI").length;
  const pendingCount = totalCount - approvedCount;
  const avgRating =
    totalCount > 0
      ? (reviews.reduce((sum, r) => sum + Number(r.so_sao), 0) / totalCount).toFixed(1)
      : "0.0";

  const selectedListing = eligibleListings.find(
    (item) => Number(item.id) === Number(selectedTinDangId)
  );

  return (
    <div className="dgpt-page">
      <div className="dgpt-header">
        <div>
          <p className="dgpt-subtitle">Khách hàng</p>
          <h2>
            Đánh Giá <span>Nhà Trọ & Phòng Trọ</span>
          </h2>
        </div>
      </div>

      <div className="dgpt-overview">
        <div className="dgpt-overview-card">
          <div className="dgpt-icon blue">
            <i className="fa-solid fa-star"></i>
          </div>
          <div>
            <p>Tổng đánh giá</p>
            <h4>{totalCount}</h4>
          </div>
        </div>

        <div className="dgpt-overview-card">
          <div className="dgpt-icon yellow">
            <i className="fa-solid fa-ranking-star"></i>
          </div>
          <div>
            <p>Điểm trung bình</p>
            <h4>{avgRating}/5</h4>
          </div>
        </div>

        <div className="dgpt-overview-card">
          <div className="dgpt-icon green">
            <i className="fa-solid fa-circle-check"></i>
          </div>
          <div>
            <p>Đã duyệt</p>
            <h4>{approvedCount}</h4>
          </div>
        </div>

        <div className="dgpt-overview-card">
          <div className="dgpt-icon orange">
            <i className="fa-solid fa-clock"></i>
          </div>
          <div>
            <p>Ẩn / Chờ duyệt</p>
            <h4>{pendingCount}</h4>
          </div>
        </div>
      </div>

      {/* DANH SÁCH PHÒNG TRỌ / NHÀ TRỌ ĐÃ Ở (TRẠNG THÁI DA_ROI) */}
      <div className="dgpt-form-card mb-4 text-start">
        <div className="dgpt-card-title mb-3">
          <div>
            <h5>Phòng trọ & Nhà trọ bạn đã từng ở (Đã rời đi)</h5>
            <p>
              Khi chủ trọ chuyển trạng thái người ở của bạn từ <b>Đang ở</b> sang <b>Đã rời</b>, phòng trọ / nhà trọ tương ứng sẽ hiển thị tại đây để bạn đánh giá.
            </p>
          </div>
        </div>

        {eligibleListings.length === 0 ? (
          <div className="text-center py-3 bg-light rounded border text-muted small">
            Bạn chưa có phòng trọ / nhà trọ nào ở trạng thái <b>Đã rời</b> đủ điều kiện đánh giá.
          </div>
        ) : (
          <div className="row g-3">
            {eligibleListings.map((item) => {
              const isSelected = Number(selectedTinDangId) === Number(item.id);
              const stayedRooms = item.stayed_rooms || [];

              return (
                <div className="col-md-6" key={item.id}>
                  <div
                    className={`p-3 rounded border h-100 d-flex flex-column justify-content-between ${
                      isSelected ? "border-warning bg-warning-subtle" : "bg-light"
                    }`}
                  >
                    <div>
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                        <h6 className="fw-bold mb-0 text-dark">
                          {stayedRooms[0]?.ten_nha_tro || "Nhà trọ"} — {stayedRooms[0]?.ten_phong || "Phòng trọ"}
                        </h6>
                        {item.da_danh_gia ? (
                          <span className="badge bg-success">Đã đánh giá</span>
                        ) : (
                          <span className="badge bg-primary">Có thể đánh giá</span>
                        )}
                      </div>

                      <div className="small text-secondary mb-1">
                        <i className="fa-solid fa-newspaper me-1 text-primary"></i>
                        <b>Tin đăng:</b> {item.tieu_de}
                      </div>

                      <div className="small text-muted mb-2">
                        <i className="fa-solid fa-location-dot me-1"></i>
                        {stayedRooms[0]?.dia_chi_nha_tro || item.dia_chi_chi_tiet}
                      </div>

                      {stayedRooms.length > 0 && (
                        <div className="d-flex flex-column gap-1 mb-2">
                          {stayedRooms.map((rm) => (
                            <div key={rm.nguoi_o_phong_id} className="small text-muted">
                              <i className="fa-solid fa-door-open me-1 text-warning"></i>
                              <b>{rm.ten_phong}</b> ({rm.ten_nha_tro}) • Vào:{" "}
                              {rm.ngay_vao ? new Date(rm.ngay_vao).toLocaleDateString("vi-VN") : "N/A"} — Rời:{" "}
                              {rm.ngay_roi ? new Date(rm.ngay_roi).toLocaleDateString("vi-VN") : "Đã rời"}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="text-end mt-2">
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          item.da_danh_gia
                            ? "btn-outline-secondary"
                            : isSelected
                              ? "btn-warning text-white fw-bold"
                              : "btn-outline-warning text-dark fw-semibold"
                        }`}
                        disabled={item.da_danh_gia}
                        onClick={() => setSelectedTinDangId(String(item.id))}
                      >
                        {item.da_danh_gia
                          ? "Bạn đã đánh giá"
                          : isSelected
                            ? "Đang chọn đánh giá"
                            : "Chọn phòng này để đánh giá"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="dgpt-content">
        {/* CỘT TRÁI: VIẾT ĐÁNH GIÁ MỚI */}
        <div className="dgpt-form-card">
          <div className="dgpt-card-title">
            <div>
              <h5>Viết đánh giá mới</h5>
              <p>Chia sẻ trải nghiệm chân thực của bạn về phòng trọ/nhà trọ sau khi đã ở và dọn đi</p>
            </div>
          </div>

          <form onSubmit={handleSubmitReview}>
            <div className="dgpt-form-group text-start">
              <label className="fw-bold mb-1 d-block">
                Chọn phòng trọ / nhà trọ từng ở <span className="text-danger">*</span>
              </label>
              <select
                value={selectedTinDangId}
                onChange={(e) => setSelectedTinDangId(e.target.value)}
                required
                className="form-select"
              >
                <option value="">-- Chọn phòng trọ / nhà trọ từng ở --</option>
                {eligibleListings.length === 0 ? (
                  <option disabled value="">
                    (Bạn chưa có phòng trọ nào đã trả phòng dọn đi để đánh giá)
                  </option>
                ) : (
                  eligibleListings.map((item) => (
                    <option key={item.id} value={item.id} disabled={item.da_danh_gia}>
                      {formatOptionLabel(item)} {item.da_danh_gia ? "(Đã đánh giá)" : ""}
                    </option>
                  ))
                )}
              </select>
            </div>

            {selectedListing && (
              <div className="p-2 rounded bg-light border small text-start mt-2">
                <div>
                  <b>Nhà trọ:</b> {selectedListing.stayed_rooms?.[0]?.ten_nha_tro || "N/A"}
                </div>
                <div>
                  <b>Phòng:</b>{" "}
                  {(selectedListing.stayed_rooms || [])
                    .map((r) => r.ten_phong)
                    .filter(Boolean)
                    .join(", ") || "N/A"}
                </div>
                <div>
                  <b>Tin đăng:</b> {selectedListing.tieu_de}
                </div>
              </div>
            )}

            <div className="dgpt-form-group text-start mt-3">
              <label className="fw-bold mb-1 d-block">
                Điểm đánh giá <span className="text-danger">*</span>
              </label>
              <div className="dgpt-stars-select">
                {[1, 2, 3, 4, 5].map((star) => (
                  <i
                    key={star}
                    className={star <= rating ? "fa-solid fa-star active" : "fa-regular fa-star"}
                    onClick={() => setRating(star)}
                    style={{ cursor: "pointer", fontSize: "24px" }}
                  ></i>
                ))}
                <span className="ms-2 fw-semibold text-warning">{rating} sao</span>
              </div>
            </div>

            <div className="dgpt-form-group text-start mt-3">
              <label className="fw-bold mb-1 d-block">
                Nội dung đánh giá <span className="text-danger">*</span>
              </label>
              <textarea
                rows="5"
                placeholder="Nhập cảm nhận chân thực của bạn về chất lượng phòng trọ, thái độ chủ trọ, an ninh, giá cả dịch vụ..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                required
                className="form-control"
              ></textarea>
            </div>

            <button
              type="submit"
              className="dgpt-submit-btn w-100 mt-4 py-2 fw-bold text-white bg-warning border-0 rounded shadow-sm"
            >
              <i className="fa-solid fa-paper-plane me-1"></i>
              GỬI ĐÁNH GIÁ
            </button>
          </form>
        </div>

        {/* CỘT PHẢI: DANH SÁCH ĐÁNH GIÁ CỦA BẢN THÂN */}
        <div className="dgpt-list-card">
          <div className="dgpt-list-header">
            <div className="text-start">
              <h5>Đánh giá của tôi</h5>
              <p>Danh sách các phản hồi bạn đã gửi lên hệ thống</p>
            </div>

            <select
              className="form-select form-select-sm w-auto"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="ALL">Tất cả</option>
              <option value="HIEN_THI">Đã duyệt</option>
              <option value="AN_HIEN_THI">Ẩn</option>
            </select>
          </div>

          <div className="dgpt-review-list">
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-warning" role="status">
                  <span className="visually-hidden">Đang tải...</span>
                </div>
              </div>
            ) : filteredReviews.length === 0 ? (
              <div className="text-center py-5 bg-light rounded border">
                <i className="fa-solid fa-star-half-stroke text-muted fs-1 mb-3"></i>
                <p className="text-secondary fw-medium">
                  Bạn chưa gửi đánh giá nào hoặc không có đánh giá phù hợp.
                </p>
              </div>
            ) : (
              filteredReviews.map((review) => (
                <div className="dgpt-review-item" key={review.id}>
                  <img
                    src={
                      review.tin_dang?.anh_dai_dien ||
                      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=500"
                    }
                    alt={review.tin_dang?.tieu_de || "Phòng trọ"}
                  />

                  <div className="dgpt-review-info text-start">
                    <div className="dgpt-review-top">
                      <div>
                        <h6>{review.tin_dang?.tieu_de || "Bài đăng trọ"}</h6>
                        <p className="text-muted small">
                          <i className="fa-solid fa-location-dot me-1"></i>
                          {review.tin_dang?.dia_chi_chi_tiet || "Không rõ địa chỉ"}
                        </p>
                      </div>

                      <span
                        className={
                          review.trang_thai === "HIEN_THI"
                            ? "dgpt-status approved"
                            : "dgpt-status pending"
                        }
                      >
                        {review.trang_thai === "HIEN_THI" ? "Đã duyệt" : "Đang ẩn"}
                      </span>
                    </div>

                    <div className="dgpt-rating my-2 text-warning">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <i
                          key={star}
                          className={
                            star <= review.so_sao ? "fa-solid fa-star" : "fa-regular fa-star"
                          }
                        ></i>
                      ))}
                      <span className="text-muted small ms-2">{review.so_sao}/5 sao</span>
                    </div>

                    <p className="dgpt-review-content text-secondary italic">
                      "{review.binh_luan}"
                    </p>

                    <div className="dgpt-review-bottom mt-3 d-flex justify-content-between align-items-center">
                      <span className="text-muted small">
                        <i className="fa-regular fa-calendar me-1"></i>
                        {review.tao_luc
                          ? new Date(review.tao_luc).toLocaleDateString("vi-VN")
                          : "Hôm nay"}
                      </span>

                      <div>
                        <button
                          className="dgpt-delete-btn btn btn-sm btn-outline-danger py-0 px-2 rounded"
                          onClick={() => handleDeleteReview(review.id)}
                        >
                          <i className="fa-solid fa-trash me-1"></i>Xoá
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
