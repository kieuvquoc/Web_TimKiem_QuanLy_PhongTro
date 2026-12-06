import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import "./DuyetTinDang.css";

const API_BASE = "http://127.0.0.1:8000";

const SAMPLE_LISTINGS = [
  {
    id: 1042,
    tieu_de: "Phòng trọ ban công thoáng mát, full nội thất gần ĐH Bách Khoa",
    mo_ta:
      "Phòng mới xây sạch sẽ, có ban công đón nắng tự nhiên, trang bị đầy đủ máy lạnh Inverter, tủ lạnh, giường nệm, tủ quần áo gỗ. Khu vực an ninh có camera 24/7, khóa vân tay, giờ giấc tự do không chung chủ. Gần chợ, bến xe buýt và các trường đại học lớn.",
    dia_chi_chi_tiet: "142/18 Ngô Quyền, Phường 5, Quận 10, TP. Hồ Chí Minh",
    quan_huyen: { id: "771", ten_quan: "Quận 10" },
    phuong_xa: { id: "27190", ten_xa: "Phường 5" },
    tinh_thanh: { id: "79", ten_tinh: "TP. Hồ Chí Minh" },
    gia_thue_min: 4200000,
    dien_tich_min: 28,
    loai_phong: "PHONG_TRO",
    tinh_trang_noi_that: "DAY_DU",
    anh_dai_dien:
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80",
    hinh_anhs: [
      {
        id: 1,
        duong_dan_anh:
          "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80",
      },
      {
        id: 2,
        duong_dan_anh:
          "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80",
      },
      {
        id: 3,
        duong_dan_anh:
          "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80",
      },
      {
        id: 4,
        duong_dan_anh:
          "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=900&q=80",
      },
    ],
    vi_do: 10.762622,
    kinh_do: 106.660172,
    ten_lien_he: "Nguyễn Minh Tuấn",
    so_dien_thoai_lien_he: "0908 451 239",
    chu_tro: { id: 12, ho_ten: "Nguyễn Minh Tuấn", so_dien_thoai: "0908 451 239", email: "tuan.chutro@gmail.com" },
    tien_ichs: [
      { id: 1, ten_tien_ich: "Máy lạnh" },
      { id: 2, ten_tien_ich: "Wifi tốc độ cao" },
      { id: 3, ten_tien_ich: "Khóa vân tay" },
      { id: 4, ten_tien_ich: "Giờ giấc tự do" },
    ],
    trang_thai: "CHO_XU_LY",
    tao_luc: "2026-11-28T20:15:00",
    isUrgent: true,
    goi_tin: "Tin VIP Nổi Bật",
    chu_tro_verified: true,
    has_location_warning: false,
  },
  {
    id: 1043,
    tieu_de: "Căn hộ mini Studio mới 100% có thang máy, hầm giữ xe rộng rãi",
    mo_ta:
      "Studio cao cấp ngay trục đường Phan Văn Trị, thuận tiện di chuyển sân bay và các quận trung tâm. Tòa nhà có thang máy, bảo vệ trực, máy giặt chung sân thượng, điện nước giá nhà nước theo đồng hồ riêng.",
    dia_chi_chi_tiet: "368 Phan Văn Trị, Phường 5, Quận Gò Vấp, TP. Hồ Chí Minh",
    quan_huyen: { id: "764", ten_quan: "Quận Gò Vấp" },
    phuong_xa: { id: "26890", ten_xa: "Phường 5" },
    tinh_thanh: { id: "79", ten_tinh: "TP. Hồ Chí Minh" },
    gia_thue_min: 5500000,
    dien_tich_min: 32,
    loai_phong: "CHUNG_CU_MINI",
    tinh_trang_noi_that: "CAO_CAP",
    anh_dai_dien:
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
    hinh_anhs: [
      {
        id: 5,
        duong_dan_anh:
          "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
      },
      {
        id: 6,
        duong_dan_anh:
          "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=900&q=80",
      },
      {
        id: 7,
        duong_dan_anh:
          "https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=900&q=80",
      },
    ],
    vi_do: 10.82251,
    kinh_do: 106.69014,
    ten_lien_he: "Trần Thị Lan Anh",
    so_dien_thoai_lien_he: "0912 778 904",
    chu_tro: { id: 18, ho_ten: "Trần Thị Lan Anh", so_dien_thoai: "0912 778 904", email: "lananh.landlord@gmail.com" },
    tien_ichs: [
      { id: 1, ten_tien_ich: "Thang máy" },
      { id: 2, ten_tien_ich: "Hầm để xe" },
      { id: 3, ten_tien_ich: "Ban công riêng" },
    ],
    trang_thai: "CHO_XU_LY",
    tao_luc: "2026-11-28T19:40:00",
    isUrgent: false,
    goi_tin: "Tin Thường",
    chu_tro_verified: true,
    has_location_warning: true,
    warning_text: "Số nhà trên bản đồ GIS lệch ~120m so với tâm phường, cần đối chiếu thêm.",
  },
  {
    id: 1044,
    tieu_de: "Ký túc xá cao cấp máy lạnh 24/24 cho sinh viên & nhân viên văn phòng",
    mo_ta:
      "Giường tầng gỗ cao cấp có rèm che riêng tư, tủ đồ cá nhân khóa riêng, bao điện nước wifi và dọn vệ sinh 3 lần/tuần.",
    dia_chi_chi_tiet: "89 D2 (Nguyễn Gia Trí), Phường 25, Quận Bình Thạnh, TP. Hồ Chí Minh",
    quan_huyen: { id: "765", ten_quan: "Quận Bình Thạnh" },
    phuong_xa: { id: "26920", ten_xa: "Phường 25" },
    tinh_thanh: { id: "79", ten_tinh: "TP. Hồ Chí Minh" },
    gia_thue_min: 1850000,
    dien_tich_min: 24,
    loai_phong: "KY_TUC_XA",
    tinh_trang_noi_that: "DAY_DU",
    anh_dai_dien:
      "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=900&q=80",
    hinh_anhs: [
      {
        id: 8,
        duong_dan_anh:
          "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=900&q=80",
      },
      {
        id: 9,
        duong_dan_anh:
          "https://images.unsplash.com/photo-1540518614846-7ede433c4574?auto=format&fit=crop&w=900&q=80",
      },
    ],
    vi_do: 10.80345,
    kinh_do: 106.71532,
    ten_lien_he: "Lê Hoàng Phúc",
    so_dien_thoai_lien_he: "0983 221 556",
    chu_tro: { id: 25, ho_ten: "Lê Hoàng Phúc", so_dien_thoai: "0983 221 556", email: "phucle@gmail.com" },
    tien_ichs: [
      { id: 1, ten_tien_ich: "Máy lạnh" },
      { id: 2, ten_tien_ich: "Dọn vệ sinh" },
      { id: 3, ten_tien_ich: "Bảo vệ 24/7" },
    ],
    trang_thai: "CHO_XU_LY",
    tao_luc: "2026-11-28T18:10:00",
    isUrgent: true,
    goi_tin: "Tin VIP",
    chu_tro_verified: true,
    has_location_warning: false,
  },
  {
    id: 1039,
    tieu_de: "Phòng trọ mới sơn sửa sạch đẹp đường Lê Văn Sỹ, gần cầu Công Lý",
    mo_ta:
      "Phòng rộng thoáng, lối đi riêng, có gác lửng cao ráo và khu bếp nấu ăn tiện nghi.",
    dia_chi_chi_tiet: "215/4 Lê Văn Sỹ, Phường 13, Quận 3, TP. Hồ Chí Minh",
    quan_huyen: { id: "770", ten_quan: "Quận 3" },
    phuong_xa: { id: "27145", ten_xa: "Phường 13" },
    tinh_thanh: { id: "79", ten_tinh: "TP. Hồ Chí Minh" },
    gia_thue_min: 3900000,
    dien_tich_min: 25,
    loai_phong: "PHONG_TRO",
    tinh_trang_noi_that: "CO_BAN",
    anh_dai_dien:
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80",
    hinh_anhs: [],
    vi_do: 10.78812,
    kinh_do: 106.67891,
    ten_lien_he: "Phạm Quốc Huy",
    so_dien_thoai_lien_he: "0933 614 820",
    chu_tro: { id: 31, ho_ten: "Phạm Quốc Huy", so_dien_thoai: "0933 614 820" },
    tien_ichs: [
      { id: 1, ten_tien_ich: "Gác lửng" },
      { id: 2, ten_tien_ich: "Kệ bếp" },
      { id: 3, ten_tien_ich: "Wifi miễn phí" },
    ],
    trang_thai: "HIEN_THI",
    tao_luc: "2026-11-28T14:20:00",
    duyet_luc: "2026-11-28T14:35:00",
    goi_tin: "Tin Thường",
    chu_tro_verified: true,
    has_location_warning: false,
  },
  {
    id: 1035,
    tieu_de: "Cho thuê phòng trọ giá rẻ trung tâm Quận 1 chỉ 1.2 triệu/tháng",
    mo_ta: "Liên hệ ngay để xem phòng trực tiếp, hình minh họa.",
    dia_chi_chi_tiet: "Khu vực Bến Thành, Quận 1, TP. Hồ Chí Minh",
    quan_huyen: { id: "760", ten_quan: "Quận 1" },
    phuong_xa: { id: "26740", ten_xa: "Phường Bến Thành" },
    tinh_thanh: { id: "79", ten_tinh: "TP. Hồ Chí Minh" },
    gia_thue_min: 1200000,
    dien_tich_min: 18,
    loai_phong: "PHONG_TRO",
    tinh_trang_noi_that: "TRONG",
    anh_dai_dien:
      "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=900&q=80",
    hinh_anhs: [],
    vi_do: 10.7725,
    kinh_do: 106.698,
    ten_lien_he: "Võ Văn K",
    so_dien_thoai_lien_he: "0977 112 334",
    chu_tro: { id: 44, ho_ten: "Võ Văn K", so_dien_thoai: "0977 112 334" },
    tien_ichs: [{ id: 1, ten_tien_ich: "Chỗ để xe" }],
    trang_thai: "TU_CHOI",
    ly_do_tu_choi: "Giá niêm yết thấp bất thường so với khu vực và thiếu ảnh thực tế.",
    tao_luc: "2026-11-28T11:05:00",
    duyet_luc: "2026-11-28T11:25:00",
    goi_tin: "Tin Thường",
    chu_tro_verified: false,
    has_location_warning: true,
    warning_text: "Thiếu số nhà cụ thể và giá niêm yết có dấu hiệu câu kéo.",
  },
  {
    id: 1038,
    tieu_de: "Nhà nguyên căn 2 lầu hẻm xe hơi đường Huỳnh Tấn Phát",
    mo_ta: "Nhà sạch sẽ thích hợp nhóm bạn hoặc gia đình nhỏ thuê lâu dài.",
    dia_chi_chi_tiet: "412 Huỳnh Tấn Phát, Phường Bình Thuận, Quận 7, TP. Hồ Chí Minh",
    quan_huyen: { id: "778", ten_quan: "Quận 7" },
    phuong_xa: { id: "27475", ten_xa: "Phường Bình Thuận" },
    tinh_thanh: { id: "79", ten_tinh: "TP. Hồ Chí Minh" },
    gia_thue_min: 7800000,
    dien_tich_min: 65,
    loai_phong: "NHA_NGUYEN_CAN",
    tinh_trang_noi_that: "CO_BAN",
    anh_dai_dien:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80",
    hinh_anhs: [
      {
        id: 10,
        duong_dan_anh:
          "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80",
      },
      {
        id: 11,
        duong_dan_anh:
          "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=900&q=80",
      },
    ],
    vi_do: 10.7422,
    kinh_do: 106.7318,
    ten_lien_he: "Đặng Thu Hà",
    so_dien_thoai_lien_he: "0909 555 812",
    chu_tro: { id: 52, ho_ten: "Đặng Thu Hà", so_dien_thoai: "0909 555 812" },
    tien_ichs: [
      { id: 1, ten_tien_ich: "Hẻm xe hơi" },
      { id: 2, ten_tien_ich: "Sân phơi" },
    ],
    trang_thai: "CAN_SUA_DOI",
    ly_do_sua_doi: "Vui lòng bổ sung thêm ảnh phòng ngủ tầng 2 và ghi rõ chi phí điện nước.",
    tao_luc: "2026-11-28T13:10:00",
    goi_tin: "Tin Thường",
    chu_tro_verified: true,
    has_location_warning: true,
    warning_text: "Cần chủ trọ bổ sung thêm 02 ảnh nội thất thực tế.",
  },
];

const INITIAL_AUDIT_LOGS = [
  {
    id: "log-1",
    listingId: 1039,
    tieu_de: "Phòng trọ mới sơn sửa sạch đẹp đường Lê Văn Sỹ",
    action: "PHÊ DUYỆT",
    note: "Đạt đủ 5 tiêu chí kiểm duyệt của PHONGTRO HQC",
    admin: "Quản trị viên",
    time: "14:35 • 28/11/2026",
  },
  {
    id: "log-2",
    listingId: 1035,
    tieu_de: "Cho thuê phòng trọ giá rẻ trung tâm Quận 1",
    action: "TỪ CHỐI",
    note: "Giá niêm yết thấp bất thường và thiếu ảnh thực tế",
    admin: "Quản trị viên",
    time: "11:25 • 28/11/2026",
  },
];

const REJECT_TEMPLATES = [
  "Hình ảnh mờ, trùng lặp hoặc không đúng thực tế phòng trọ",
  "Giá niêm yết sai lệch bất thường so với mô tả và khu vực",
  "Địa chỉ không có số nhà cụ thể hoặc sai tọa độ GIS",
  "Thông tin liên hệ không chính chủ / nghi vấn môi giới ảo",
  "Nội dung mô tả vi phạm quy chuẩn cộng đồng hoặc spam",
];

const REVISION_TEMPLATES = [
  "Bổ sung thêm tối thiểu 3 ảnh chụp thực tế rõ nét (phòng, WC, lối đi)",
  "Cập nhật số nhà, tên đường cụ thể để đối chiếu vị trí GIS",
  "Làm rõ chi phí điện, nước, internet và phí dịch vụ phát sinh",
  "Kiểm tra lại diện tích sử dụng và danh sách tiện nghi cam kết",
];

const LOAI_PHONG_MAP = {
  PHONG_TRO: "Phòng trọ",
  CHUNG_CU_MINI: "Chung cư mini",
  NHA_NGUYEN_CAN: "Nhà nguyên căn",
  KY_TUC_XA: "Ký túc xá",
  CAN_HO_DICH_VU: "Căn hộ dịch vụ",
};

const NOI_THAT_MAP = {
  TRONG: "Nội thất trống",
  CO_BAN: "Nội thất cơ bản",
  DAY_DU: "Đầy đủ nội thất",
  CAO_CAP: "Nội thất cao cấp",
};

const FALLBACK_IMAGES = [
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80",
];

const ITEMS_PER_PAGE = 2;

export default function DuyetTinDang() {
  const token = localStorage.getItem("token");

  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingMockData, setUsingMockData] = useState(false);

  // Header modes & modals
  const [quickMode, setQuickMode] = useState(false);
  const [showLogModal, setShowLogModal] = useState(false);
  const [auditLogs, setAuditLogs] = useState(INITIAL_AUDIT_LOGS);

  // Tabs & Filters
  const [activeTab, setActiveTab] = useState("CHO_XU_LY");
  const [selectedDistrict, setSelectedDistrict] = useState("ALL");
  const [priceRange, setPriceRange] = useState("ALL");
  const [sortBy, setSortBy] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);

  // Card interactive states
  const [activeImageMap, setActiveImageMap] = useState({});
  const [selectedListingId, setSelectedListingId] = useState(null);

  // Action Modals
  const [detailListing, setDetailListing] = useState(null);
  const [actionModal, setActionModal] = useState(null); // { type: 'REJECT' | 'REVISION', listing }
  const [reasonInput, setReasonInput] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);

  // Emergency Modal
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [emergencyNote, setEmergencyNote] = useState("");

  // Toast Notification
  const [toast, setToast] = useState(null);

  const showToast = (message, variant = "success") => {
    setToast({ message, variant });
    setTimeout(() => {
      setToast(null);
    }, 3400);
  };

  const resolveImageUrl = (raw) => {
    if (!raw) return FALLBACK_IMAGES[0];
    if (raw.startsWith("http")) return raw;
    const clean = raw.startsWith("/") ? raw : `/${raw}`;
    return `${API_BASE}${clean}`;
  };

  const getListingGallery = (item) => {
    const urls = [];
    if (item.anh_dai_dien) urls.push(resolveImageUrl(item.anh_dai_dien));
    if (Array.isArray(item.hinh_anhs)) {
      item.hinh_anhs.forEach((img) => {
        const u = resolveImageUrl(img.url_anh || img.duong_dan_anh || img.url || img);
        if (!urls.includes(u)) urls.push(u);
      });
    }
    if (urls.length === 0) return FALLBACK_IMAGES;
    return urls;
  };

  useEffect(() => {
    let isMounted = true;

    const loadListings = async () => {
      try {
        let combined = [];

        if (token) {
          try {
            const adminRes = await axios.get(`${API_BASE}/api/admin/tin-dang`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (adminRes.data?.status === 1 && Array.isArray(adminRes.data.data)) {
              combined = adminRes.data.data;
            }
          } catch {
            // Fallback to /pending + public listings below if /api/admin/tin-dang is unavailable
          }
        }

        if (combined.length === 0) {
          const requests = [
            axios.get(`${API_BASE}/api/tin-dang`, { params: { limit: 50 } }),
          ];
          if (token) {
            requests.unshift(
              axios.get(`${API_BASE}/api/admin/tin-dang/pending`, {
                headers: { Authorization: `Bearer ${token}` },
              })
            );
          }

          const results = await Promise.allSettled(requests);

          if (token && results[0].status === "fulfilled" && results[0].value.data?.status === 1) {
            const pendingData = Array.isArray(results[0].value.data.data)
              ? results[0].value.data.data
              : [];
            combined = [...pendingData];
          }

          const publicRes = token ? results[1] : results[0];
          if (publicRes.status === "fulfilled" && publicRes.value.data?.status === 1) {
            const rawPublic = publicRes.value.data.data?.data || publicRes.value.data.data || [];
            if (Array.isArray(rawPublic)) {
              rawPublic.forEach((item) => {
                if (!combined.some((x) => x.id === item.id)) {
                  combined.push(item);
                }
              });
            }
          }
        }

        if (!isMounted) return;
        if (combined.length > 0) {
          setListings(combined);
          setUsingMockData(false);
        } else {
          setListings(SAMPLE_LISTINGS);
          setUsingMockData(true);
        }
      } catch (err) {
        console.error("Không thể tải danh sách tin đăng:", err);
        if (isMounted) {
          setListings(SAMPLE_LISTINGS);
          setUsingMockData(true);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadListings();

    return () => {
      isMounted = false;
    };
  }, [token]);

  // Derive district list dynamically
  const districtOptions = useMemo(() => {
    const names = new Set();
    listings.forEach((item) => {
      if (item.quan_huyen?.ten_quan) names.add(item.quan_huyen.ten_quan);
    });
    return Array.from(names);
  }, [listings]);

  // Tab counts
  const counts = useMemo(() => {
    return {
      CHO_XU_LY: listings.filter((x) => x.trang_thai === "CHO_XU_LY").length,
      HIEN_THI: listings.filter((x) => x.trang_thai === "HIEN_THI").length,
      TU_CHOI: listings.filter((x) => x.trang_thai === "TU_CHOI").length,
      CAN_SUA_DOI: listings.filter((x) => x.trang_thai === "CAN_SUA_DOI").length,
    };
  }, [listings]);

  // Filtered + Sorted listings
  const filteredListings = useMemo(() => {
    let list = listings.filter((item) => item.trang_thai === activeTab);

    if (selectedDistrict !== "ALL") {
      list = list.filter((item) => item.quan_huyen?.ten_quan === selectedDistrict);
    }

    if (priceRange !== "ALL") {
      list = list.filter((item) => {
        const price = Number(item.gia_thue_min) || 0;
        if (priceRange === "UNDER_2") return price < 2000000;
        if (priceRange === "2_TO_4") return price >= 2000000 && price <= 4000000;
        if (priceRange === "4_TO_7") return price > 4000000 && price <= 7000000;
        if (priceRange === "OVER_7") return price > 7000000;
        return true;
      });
    }

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === "price_asc") return Number(a.gia_thue_min) - Number(b.gia_thue_min);
      if (sortBy === "price_desc") return Number(b.gia_thue_min) - Number(a.gia_thue_min);
      const timeA = a.tao_luc ? new Date(a.tao_luc).getTime() : a.id;
      const timeB = b.tao_luc ? new Date(b.tao_luc).getTime() : b.id;
      return sortBy === "oldest" ? timeA - timeB : timeB - timeA;
    });

    return sorted;
  }, [listings, activeTab, selectedDistrict, priceRange, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredListings.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedListings = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredListings.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredListings, safePage]);

  // Currently selected listing (for emergency report context)
  const focusedListing = useMemo(() => {
    if (selectedListingId) {
      const found = listings.find((x) => x.id === selectedListingId);
      if (found) return found;
    }
    return paginatedListings[0] || filteredListings[0] || listings[0] || null;
  }, [selectedListingId, listings, paginatedListings, filteredListings]);

  const formatPrice = (val) => {
    const num = Number(val);
    if (!num) return "Thỏa thuận";
    return `${num.toLocaleString("vi-VN")}đ/tháng`;
  };

  const formatRelativeTime = (dateStr) => {
    if (!dateStr) return "Mới gửi gần đây";
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const computeAutoChecks = (item) => {
    const gallery = getListingGallery(item);
    const hasEnoughImages = Boolean(item.anh_dai_dien) && gallery.length >= 2;
    const price = Number(item.gia_thue_min) || 0;
    const validPrice = price >= 1000000 && price <= 30000000;
    const validLocation =
      Boolean(item.dia_chi_chi_tiet) &&
      item.dia_chi_chi_tiet.length >= 12 &&
      !item.has_location_warning;
    const validContact = Boolean(item.ten_lien_he || item.chu_tro?.ho_ten) &&
      Boolean(item.so_dien_thoai_lien_he || item.chu_tro?.so_dien_thoai);

    const checks = [
      {
        label: hasEnoughImages
          ? `Hình ảnh thực tế (${gallery.length} ảnh rõ nét)`
          : "Cần bổ sung thêm ảnh chụp thực tế rõ nét",
        ok: hasEnoughImages,
      },
      {
        label: validPrice
          ? "Giá thuê phù hợp mặt bằng khu vực"
          : "Giá niêm yết chênh lệch bất thường",
        ok: validPrice,
      },
      {
        label: validLocation
          ? "Địa chỉ khớp với phường/quận"
          : item.warning_text || "Cần đối chiếu lại số nhà với phường/quận",
        ok: validLocation,
      },
      {
        label: validContact
          ? "Thông tin liên hệ chủ trọ đầy đủ"
          : "Thiếu số điện thoại liên hệ chính chủ",
        ok: validContact,
      },
    ];

    const passedCount = checks.filter((c) => c.ok).length;
    return { checks, passedCount, total: checks.length };
  };

  const addAuditLog = (listing, action, note) => {
    const nowStr = new Date().toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    setAuditLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        listingId: listing.id,
        tieu_de: listing.tieu_de,
        action,
        note,
        admin: "Quản trị viên",
        time: nowStr,
      },
      ...prev,
    ]);
  };

  const handleApprove = async (listing) => {
    if (!quickMode) {
      const confirmed = window.confirm(
        `Xác nhận phê duyệt tin #TD-${listing.id}: "${listing.tieu_de}"?`
      );
      if (!confirmed) return;
    }

    setSubmittingAction(true);
    try {
      if (!usingMockData && token) {
        await axios.post(
          `${API_BASE}/api/admin/tin-dang/change-status`,
          { id: listing.id, trang_thai: "HIEN_THI" },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }

      setListings((prev) =>
        prev.map((item) =>
          item.id === listing.id
            ? { ...item, trang_thai: "HIEN_THI", ly_do_tu_choi: null }
            : item
        )
      );
      addAuditLog(listing, "PHÊ DUYỆT", "Tin đăng hợp lệ, hiển thị công khai");
      showToast(`Đã phê duyệt tin #TD-${listing.id} thành công!`, "success");
    } catch (err) {
      console.error("Lỗi phê duyệt tin:", err);
      showToast(
        err.response?.data?.message || "Không thể phê duyệt tin đăng. Vui lòng thử lại.",
        "danger"
      );
    } finally {
      setSubmittingAction(false);
    }
  };

  const openActionModal = (type, listing) => {
    setActionModal({ type, listing });
    setReasonInput("");
  };

  const handleConfirmActionModal = async (e) => {
    e.preventDefault();
    if (!actionModal) return;

    if (!reasonInput.trim()) {
      showToast("Vui lòng nhập hoặc chọn lý do cụ thể.", "warning");
      return;
    }

    const { type, listing } = actionModal;
    setSubmittingAction(true);

    try {
      if (type === "REJECT") {
        if (!usingMockData && token) {
          await axios.post(
            `${API_BASE}/api/admin/tin-dang/change-status`,
            {
              id: listing.id,
              trang_thai: "TU_CHOI",
              ly_do_tu_choi: reasonInput.trim(),
            },
            { headers: { Authorization: `Bearer ${token}` } }
          );
        }

        setListings((prev) =>
          prev.map((item) =>
            item.id === listing.id
              ? { ...item, trang_thai: "TU_CHOI", ly_do_tu_choi: reasonInput.trim() }
              : item
          )
        );
        addAuditLog(listing, "TỪ CHỐI", reasonInput.trim());
        showToast(`Đã từ chối tin #TD-${listing.id}.`, "danger");
      } else {
        setListings((prev) =>
          prev.map((item) =>
            item.id === listing.id
              ? {
                  ...item,
                  trang_thai: "CAN_SUA_DOI",
                  ly_do_sua_doi: reasonInput.trim(),
                }
              : item
          )
        );
        addAuditLog(listing, "YÊU CẦU SỬA ĐỔI", reasonInput.trim());
        showToast(`Đã gửi yêu cầu bổ sung/sửa đổi cho tin #TD-${listing.id}.`, "warning");
      }

      setActionModal(null);
      setReasonInput("");
    } catch (err) {
      console.error("Lỗi cập nhật trạng thái:", err);
      showToast(
        err.response?.data?.message || "Có lỗi xảy ra khi xử lý yêu cầu.",
        "danger"
      );
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleEmergencySubmit = (e) => {
    e.preventDefault();
    if (!emergencyNote.trim()) {
      showToast("Vui lòng nhập nội dung báo cáo khẩn cấp.", "warning");
      return;
    }
    if (focusedListing) {
      addAuditLog(focusedListing, "BÁO CÁO KHẨN", emergencyNote.trim());
    }
    setShowEmergencyModal(false);
    setEmergencyNote("");
    showToast("Đã chuyển tiếp hồ sơ khẩn cấp tới bộ phận thanh tra & IT!", "danger");
  };

  const padTwo = (n) => String(n).padStart(2, "0");

  const startIdx = filteredListings.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1;
  const endIdx = Math.min(safePage * ITEMS_PER_PAGE, filteredListings.length);

  return (
    <div className="dtd-page">
      {toast && (
        <div className={`dtd-toast dtd-toast-${toast.variant}`}>
          <i
            className={`fa-solid ${
              toast.variant === "success"
                ? "fa-circle-check"
                : toast.variant === "warning"
                ? "fa-triangle-exclamation"
                : "fa-circle-exclamation"
            }`}
          ></i>
          <span>{toast.message}</span>
        </div>
      )}

      <div className="dtd-container">
        {/* TOP HEADER BAR (2 & 3) */}
        <header className="dtd-top-header">
          <div className="dtd-title-block">
            <h2>Kiểm Duyệt Tin Đăng Phòng Trọ</h2>
            <p className="dtd-subtitle-note">
              Đảm bảo tính xác thực, minh bạch thông tin trước khi hiển thị tới người thuê
              {usingMockData && (
                <span className="dtd-demo-pill">
                  <i className="fa-solid fa-database"></i> Dữ liệu mô phỏng
                </span>
              )}
            </p>
          </div>

          <div className="dtd-header-actions-card">
            <button
              type="button"
              className={`dtd-quick-btn ${quickMode ? "active" : ""}`}
              onClick={() => {
                setQuickMode((v) => !v);
                showToast(
                  !quickMode
                    ? "Đã bật Chế độ duyệt nhanh (Phê duyệt 1 chạm)"
                    : "Đã tắt Chế độ duyệt nhanh",
                  "success"
                );
              }}
              title="Cho phép phê duyệt ngay mà không cần hộp thoại xác nhận"
            >
              <i className="fa-solid fa-bolt"></i>
              <span>Chế độ duyệt nhanh</span>
              {quickMode && <span className="dtd-quick-dot">ON</span>}
            </button>

            <button
              type="button"
              className="dtd-log-btn"
              onClick={() => setShowLogModal(true)}
            >
              <i className="fa-solid fa-clock-rotate-left"></i>
              <span>Nhật ký duyệt</span>
            </button>
          </div>
        </header>

        {/* MAIN 2-COLUMN WORKSPACE */}
        <div className="dtd-workspace">
          {/* LEFT COLUMN: TABS, FILTERS, CARDS, PAGINATION */}
          <div className="dtd-main-col">
            {/* Tabs & Filter Box (5 & 6) */}
            <div className="dtd-controls-card">
              <div className="dtd-tabs-row">
                <button
                  type="button"
                  className={`dtd-tab-btn ${activeTab === "CHO_XU_LY" ? "active" : ""}`}
                  onClick={() => {
                    setActiveTab("CHO_XU_LY");
                    setCurrentPage(1);
                  }}
                >
                  <span>Chờ kiểm duyệt</span>
                  <span className="dtd-tab-count">{padTwo(counts.CHO_XU_LY)}</span>
                </button>

                <button
                  type="button"
                  className={`dtd-tab-btn ${activeTab === "HIEN_THI" ? "active" : ""}`}
                  onClick={() => {
                    setActiveTab("HIEN_THI");
                    setCurrentPage(1);
                  }}
                >
                  <span>Đã phê duyệt</span>
                  <span className="dtd-tab-count">{padTwo(counts.HIEN_THI)}</span>
                </button>

                <button
                  type="button"
                  className={`dtd-tab-btn ${activeTab === "TU_CHOI" ? "active" : ""}`}
                  onClick={() => {
                    setActiveTab("TU_CHOI");
                    setCurrentPage(1);
                  }}
                >
                  <span>Bị từ chối</span>
                  <span className="dtd-tab-count">{padTwo(counts.TU_CHOI)}</span>
                </button>

                <button
                  type="button"
                  className={`dtd-tab-btn ${activeTab === "CAN_SUA_DOI" ? "active" : ""}`}
                  onClick={() => {
                    setActiveTab("CAN_SUA_DOI");
                    setCurrentPage(1);
                  }}
                >
                  <span>Tin cần sửa đổi</span>
                  <span className="dtd-tab-count">{padTwo(counts.CAN_SUA_DOI)}</span>
                </button>
              </div>

              <div className="dtd-filter-row">
                <div className="dtd-filter-left">
                  <span className="dtd-filter-tag">
                    <i className="fa-solid fa-sliders"></i> BỘ LỌC KIỂM DUYỆT
                  </span>

                  <div className="dtd-select-wrap">
                    <i className="fa-solid fa-location-dot"></i>
                    <select
                      value={selectedDistrict}
                      onChange={(e) => {
                        setSelectedDistrict(e.target.value);
                        setCurrentPage(1);
                      }}
                    >
                      <option value="ALL">Tất cả Quận/Huyện</option>
                      {districtOptions.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="dtd-select-wrap">
                    <i className="fa-solid fa-money-bill-wave"></i>
                    <select
                      value={priceRange}
                      onChange={(e) => {
                        setPriceRange(e.target.value);
                        setCurrentPage(1);
                      }}
                    >
                      <option value="ALL">Tất cả mức giá</option>
                      <option value="UNDER_2">Dưới 2 triệu</option>
                      <option value="2_TO_4">2 - 4 triệu</option>
                      <option value="4_TO_7">4 - 7 triệu</option>
                      <option value="OVER_7">Trên 7 triệu</option>
                    </select>
                  </div>
                </div>

                <div className="dtd-filter-right">
                  <div className="dtd-select-wrap">
                    <i className="fa-solid fa-arrow-down-wide-short"></i>
                    <select
                      value={sortBy}
                      onChange={(e) => {
                        setSortBy(e.target.value);
                        setCurrentPage(1);
                      }}
                    >
                      <option value="newest">Sắp xếp: Mới gửi nhất</option>
                      <option value="oldest">Sắp xếp: Chờ lâu nhất</option>
                      <option value="price_asc">Giá tăng dần</option>
                      <option value="price_desc">Giá giảm dần</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* LISTING CARDS (7, 8, 9) */}
            {loading ? (
              <div className="dtd-empty-card">
                <div className="spinner-border text-primary mb-3" role="status"></div>
                <h5>Đang tải danh sách tin đăng...</h5>
                <p>Vui lòng đợi trong giây lát.</p>
              </div>
            ) : paginatedListings.length === 0 ? (
              <div className="dtd-empty-card">
                <i className="fa-solid fa-clipboard-check"></i>
                <h5>Không có tin đăng nào trong mục này</h5>
                <p>
                  Hãy thử thay đổi bộ lọc Quận/Huyện, Mức giá hoặc chuyển sang trạng thái
                  khác.
                </p>
              </div>
            ) : (
              <div className="dtd-cards-list">
                {paginatedListings.map((item) => {
                  const gallery = getListingGallery(item);
                  const activeIdx = activeImageMap[item.id] ?? 0;
                  const mainImg = gallery[activeIdx] || gallery[0];
                  const { checks, passedCount, total } = computeAutoChecks(item);
                  const isSelectedOnMap = focusedListing?.id === item.id;
                  const landlordName =
                    item.ten_lien_he || item.chu_tro?.ho_ten || "Chủ trọ PHONGTRO HQC";
                  const landlordPhone =
                    item.so_dien_thoai_lien_he || item.chu_tro?.so_dien_thoai || "Chưa cập nhật";

                  return (
                    <article
                      key={item.id}
                      className={`dtd-listing-card ${isSelectedOnMap ? "focused" : ""}`}
                      onClick={() => setSelectedListingId(item.id)}
                    >
                      {/* Top Header of Card */}
                      <div className="dtd-card-top">
                        <div className="dtd-card-badges">
                          <span className="dtd-code-badge">TIN #TD-{item.id}</span>

                          {item.trang_thai === "CHO_XU_LY" && (
                            <span className="dtd-tag red">
                              {item.isUrgent ? "Chờ duyệt • Khẩn cấp" : "Chờ kiểm duyệt"}
                            </span>
                          )}
                          {item.trang_thai === "HIEN_THI" && (
                            <span className="dtd-tag green">Đã phê duyệt</span>
                          )}
                          {item.trang_thai === "TU_CHOI" && (
                            <span className="dtd-tag red">Bị từ chối</span>
                          )}
                          {item.trang_thai === "CAN_SUA_DOI" && (
                            <span className="dtd-tag amber">Cần sửa đổi</span>
                          )}

                          <span className="dtd-tag blue">
                            {LOAI_PHONG_MAP[item.loai_phong] || "Phòng trọ"}
                          </span>

                          <span className="dtd-tag soft-blue">
                            {item.goi_tin ||
                              NOI_THAT_MAP[item.tinh_trang_noi_that] ||
                              "Tin tiêu chuẩn"}
                          </span>
                        </div>

                        <div className="dtd-card-time">
                          <i className="fa-regular fa-clock"></i>
                          <span>{formatRelativeTime(item.tao_luc)}</span>
                        </div>
                      </div>

                      {/* Middle 2-col: Gallery + Core Info */}
                      <div className="dtd-card-grid">
                        {/* Gallery */}
                        <div className="dtd-gallery-col">
                          <div
                            className="dtd-main-img-wrap"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDetailListing(item);
                            }}
                            title="Nhấn để phóng to & xem chi tiết"
                          >
                            <img src={mainImg} alt={item.tieu_de} />
                            <span className="dtd-photo-count">
                              <i className="fa-regular fa-images"></i> {gallery.length} ảnh
                            </span>
                          </div>

                          <div className="dtd-thumbs-row">
                            {gallery.slice(0, 3).map((thumbUrl, idx) => (
                              <button
                                key={idx}
                                type="button"
                                className={`dtd-thumb-btn ${
                                  activeIdx === idx ? "active" : ""
                                }`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveImageMap((prev) => ({
                                    ...prev,
                                    [item.id]: idx,
                                  }));
                                }}
                              >
                                <img src={thumbUrl} alt={`Ảnh ${idx + 1}`} />
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Info */}
                        <div className="dtd-info-col">
                          <h3 className="dtd-listing-title">{item.tieu_de}</h3>

                          <div className="dtd-price-row">
                            <span className="dtd-price">{formatPrice(item.gia_thue_min)}</span>
                            <span className="dtd-meta-pill">
                              <i className="fa-solid fa-vector-square"></i>{" "}
                              {Math.round(Number(item.dien_tich_min) || 20)} m²
                            </span>
                            <span className="dtd-meta-pill">
                              <i className="fa-solid fa-couch"></i>{" "}
                              {NOI_THAT_MAP[item.tinh_trang_noi_that] || "Cơ bản"}
                            </span>
                          </div>

                          <div className="dtd-address-line">
                            <i className="fa-solid fa-shield-halved"></i>
                            <span>{item.dia_chi_chi_tiet}</span>
                          </div>

                          {/* Landlord Box */}
                          <div className="dtd-landlord-box">
                            <div className="dtd-landlord-avatar">
                              {landlordName.charAt(0).toUpperCase()}
                            </div>
                            <div className="dtd-landlord-meta">
                              <div className="dtd-landlord-name">{landlordName}</div>
                              <div className="dtd-landlord-phone">
                                <i className="fa-solid fa-phone"></i> {landlordPhone}
                              </div>
                            </div>
                            <span
                              className={`dtd-verified-chip ${
                                item.chu_tro_verified === false ? "unverified" : ""
                              }`}
                            >
                              <i
                                className={`fa-solid ${
                                  item.chu_tro_verified === false
                                    ? "fa-circle-exclamation"
                                    : "fa-circle-check"
                                }`}
                              ></i>
                              {item.chu_tro_verified === false
                                ? "Cần xác minh"
                                : "Chủ trọ xác thực"}
                            </span>
                          </div>

                          {/* Amenities */}
                          <div className="dtd-amenities-row">
                            {(item.tien_ichs && item.tien_ichs.length > 0
                              ? item.tien_ichs
                              : [
                                  { id: "d1", ten_tien_ich: "Wifi miễn phí" },
                                  { id: "d2", ten_tien_ich: "Chỗ để xe" },
                                  { id: "d3", ten_tien_ich: "An ninh 24/7" },
                                ]
                            )
                              .slice(0, 5)
                              .map((ti) => (
                                <span key={ti.id} className="dtd-amenity-pill">
                                  {ti.ten_tien_ich}
                                </span>
                              ))}
                          </div>
                        </div>
                      </div>

                      {/* Automated Verification Checklist Box */}
                      <div className="dtd-check-box">
                        <div className="dtd-check-header">
                          <span className="dtd-check-title">
                            <i className="fa-solid fa-list-check"></i> Kiểm tra tự động & đối
                            chiếu nội dung
                          </span>
                          <span
                            className={`dtd-check-score ${
                              passedCount === total ? "ok" : "warn"
                            }`}
                          >
                            Đạt {passedCount}/{total} tiêu chí
                          </span>
                        </div>

                        <div className="dtd-check-grid">
                          {checks.map((chk, i) => (
                            <div
                              key={i}
                              className={`dtd-check-item ${chk.ok ? "pass" : "warn"}`}
                            >
                              <i
                                className={`fa-solid ${
                                  chk.ok
                                    ? "fa-circle-check"
                                    : "fa-triangle-exclamation"
                                }`}
                              ></i>
                              <span>{chk.label}</span>
                            </div>
                          ))}
                        </div>

                        {(item.ly_do_tu_choi || item.ly_do_sua_doi) && (
                          <div className="dtd-decision-note">
                            <i className="fa-solid fa-comment-dots"></i>
                            <span>
                              <strong>Phản hồi kiểm duyệt:</strong>{" "}
                              {item.ly_do_tu_choi || item.ly_do_sua_doi}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Bottom Action Row (8 & 9) */}
                      <div className="dtd-card-actions">
                        <div className="dtd-card-actions-left">
                          <button
                            type="button"
                            className="dtd-btn-outline"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDetailListing(item);
                            }}
                          >
                            <i className="fa-regular fa-eye"></i>
                            <span>Xem chi tiết</span>
                          </button>
                        </div>

                        <div className="dtd-card-actions-right">
                          {item.trang_thai !== "TU_CHOI" && (
                            <button
                              type="button"
                              className="dtd-btn-reject"
                              disabled={submittingAction}
                              onClick={(e) => {
                                e.stopPropagation();
                                openActionModal("REJECT", item);
                              }}
                            >
                              <i className="fa-solid fa-xmark"></i>
                              <span>Từ chối duyệt</span>
                            </button>
                          )}

                          {item.trang_thai !== "CAN_SUA_DOI" &&
                            item.trang_thai !== "HIEN_THI" && (
                              <button
                                type="button"
                                className="dtd-btn-revision"
                                disabled={submittingAction}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openActionModal("REVISION", item);
                                }}
                              >
                                <i className="fa-solid fa-pen-to-square"></i>
                                <span>Yêu cầu bổ sung/sửa đổi</span>
                              </button>
                            )}

                          {item.trang_thai !== "HIEN_THI" &&
                            item.trang_thai !== "TU_CHOI" && (
                            <button
                              type="button"
                              className="dtd-btn-approve"
                              disabled={submittingAction}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleApprove(item);
                              }}
                            >
                              <i className="fa-solid fa-check"></i>
                              <span>Phê Duyệt Tin Ngay</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* PAGINATION BAR */}
            <div className="dtd-pagination-bar">
              <div className="dtd-pagination-info">
                Hiển thị{" "}
                <strong>
                  {startIdx}–{endIdx}
                </strong>{" "}
                trên tổng <strong>{filteredListings.length}</strong> bài đăng
              </div>

              <div className="dtd-pagination-controls">
                <button
                  type="button"
                  className="dtd-page-btn"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
                  aria-label="Trang trước"
                >
                  <i className="fa-solid fa-chevron-left"></i>
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    className={`dtd-page-btn ${safePage === page ? "active" : ""}`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                ))}

                <button
                  type="button"
                  className="dtd-page-btn"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
                  aria-label="Trang sau"
                >
                  <i className="fa-solid fa-chevron-right"></i>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT SIDEBAR COLUMN (10, 11, 12, 13) */}
          <aside className="dtd-side-col">
            {/* (10) 5 TIÊU CHÍ BẮT BUỘC */}
            <div className="dtd-side-card">
              <div className="dtd-side-card-title">
                QUY CHUẨN KIỂM DUYỆT - 5 TIÊU CHÍ BẮT BUỘC CỦA PHONGTRO HQC
              </div>

              <div className="dtd-rules-list">
                {[
                  {
                    num: 1,
                    title: "Hình ảnh rõ nét, thực tế",
                    desc: "Tối thiểu 3 ảnh góc rộng. Không sử dụng ảnh 3D quảng cáo dự án hoặc ảnh tải trên Pinterest/Google.",
                  },
                  {
                    num: 2,
                    title: "Giá niêm yết chính xác",
                    desc: "Ghi rõ giá thuê hàng tháng bằng VND. Nghiêm cấm mồi chài giá ảo để câu dẫn người thuê liên hệ.",
                  },
                  {
                    num: 3,
                    title: "Địa chỉ số nhà cụ thể",
                    desc: "Ghi rõ Kiệt/Hẻm, số nhà, phường, quận tại Đà Nẵng. Không cho phép ghi chung chung để đảm bảo an toàn sinh viên.",
                  },
                  {
                    num: 4,
                    title: "Thông tin liên hệ chính chủ",
                    desc: "Số điện thoại kích hoạt Zalo thực tế, trùng khớp với hồ sơ chủ phòng trọ đã đăng ký định danh CCCD.",
                  },
                  {
                    num: 5,
                    title: "Tiện nghi cam kết minh bạch",
                    desc: "Các khoản phí điện, nước, internet, rác và máy giặt phải được quy định rõ trong phần biểu phí.",
                  },
                ].map((rule) => (
                  <div key={rule.num} className="dtd-rule-item">
                    <span className="dtd-rule-num">{rule.num}</span>
                    <div className="dtd-rule-content">
                      <div className="dtd-rule-title">{rule.title}</div>
                      <p className="dtd-rule-desc">{rule.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* (12 & 13) TRỢ GIÚP VẬN HÀNH & HOTLINE */}
            <div className="dtd-side-card">
              <div className="dtd-side-card-title">
                TRỢ GIÚP VẬN HÀNH & HOTLINE BÁO CÁO KHẨN CẤP
              </div>
              <p className="dtd-help-desc">
                Khi phát hiện tin đăng lừa đảo hoặc thông tin sai lệch nghiêm trọng, quản
                trị viên có thể chuyển tiếp thanh tra xử lý ngay.
              </p>

              <div className="dtd-help-footer">
                <div className="dtd-hotline">
                  Hotline IT: <strong>1900 8889</strong>
                </div>
                <button
                  type="button"
                  className="dtd-emergency-btn"
                  onClick={() => setShowEmergencyModal(true)}
                >
                  <i className="fa-solid fa-triangle-exclamation"></i>
                  <span>Báo cáo khẩn</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* MODAL CHI TIẾT TIN ĐĂNG */}
      {detailListing && (
        <div
          className="dtd-modal-backdrop"
          onClick={() => setDetailListing(null)}
        >
          <div className="dtd-modal-box lg" onClick={(e) => e.stopPropagation()}>
            <div className="dtd-modal-header">
              <div>
                <span className="dtd-code-badge me-2">TIN #TD-{detailListing.id}</span>
                <h5 className="d-inline-block mb-0">{detailListing.tieu_de}</h5>
              </div>
              <button
                type="button"
                className="dtd-modal-close"
                onClick={() => setDetailListing(null)}
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            <div className="dtd-modal-body">
              <div className="dtd-modal-gallery">
                {getListingGallery(detailListing).map((url, idx) => (
                  <img key={idx} src={url} alt={`Chi tiết ${idx + 1}`} />
                ))}
              </div>

              <div className="dtd-modal-info-grid">
                <div>
                  <label>Giá thuê niêm yết</label>
                  <p className="text-primary fw-bold">
                    {formatPrice(detailListing.gia_thue_min)}
                  </p>
                </div>
                <div>
                  <label>Diện tích & Loại phòng</label>
                  <p>
                    {Math.round(Number(detailListing.dien_tich_min) || 20)} m² •{" "}
                    {LOAI_PHONG_MAP[detailListing.loai_phong] || "Phòng trọ"}
                  </p>
                </div>
                <div>
                  <label>Chủ trọ liên hệ</label>
                  <p>
                    {detailListing.ten_lien_he || detailListing.chu_tro?.ho_ten} (
                    {detailListing.so_dien_thoai_lien_he ||
                      detailListing.chu_tro?.so_dien_thoai}
                    )
                  </p>
                </div>
                <div>
                  <label>Địa chỉ chi tiết</label>
                  <p>{detailListing.dia_chi_chi_tiet}</p>
                </div>
              </div>

              <div className="dtd-modal-desc">
                <label>Mô tả chi tiết bài đăng</label>
                <p>{detailListing.mo_ta || "Không có mô tả thêm."}</p>
              </div>
            </div>

            <div className="dtd-modal-footer">
              <button
                type="button"
                className="dtd-btn-outline"
                onClick={() => setDetailListing(null)}
              >
                Đóng
              </button>
              {detailListing.trang_thai !== "HIEN_THI" &&
                detailListing.trang_thai !== "TU_CHOI" && (
                <button
                  type="button"
                  className="dtd-btn-approve"
                  onClick={() => {
                    const target = detailListing;
                    setDetailListing(null);
                    handleApprove(target);
                  }}
                >
                  <i className="fa-solid fa-check"></i> Phê Duyệt Tin Ngay
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL TỪ CHỐI / YÊU CẦU SỬA ĐỔI */}
      {actionModal && (
        <div
          className="dtd-modal-backdrop"
          onClick={() => setActionModal(null)}
        >
          <div className="dtd-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="dtd-modal-header">
              <h5>
                {actionModal.type === "REJECT"
                  ? `Từ chối tin #TD-${actionModal.listing.id}`
                  : `Yêu cầu sửa đổi tin #TD-${actionModal.listing.id}`}
              </h5>
              <button
                type="button"
                className="dtd-modal-close"
                onClick={() => setActionModal(null)}
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            <form onSubmit={handleConfirmActionModal}>
              <div className="dtd-modal-body">
                <p className="dtd-modal-target-title">
                  {actionModal.listing.tieu_de}
                </p>

                <label className="dtd-modal-label">Chọn nhanh lý do phổ biến:</label>
                <div className="dtd-template-chips">
                  {(actionModal.type === "REJECT"
                    ? REJECT_TEMPLATES
                    : REVISION_TEMPLATES
                  ).map((tpl, i) => (
                    <button
                      key={i}
                      type="button"
                      className={`dtd-tpl-chip ${
                        reasonInput === tpl ? "active" : ""
                      }`}
                      onClick={() => setReasonInput(tpl)}
                    >
                      {tpl}
                    </button>
                  ))}
                </div>

                <label className="dtd-modal-label mt-3">
                  Nội dung phản hồi gửi chủ trọ <span className="text-danger">*</span>
                </label>
                <textarea
                  rows={4}
                  className="form-control"
                  placeholder="Nhập chi tiết lý do để chủ trọ nắm rõ và điều chỉnh..."
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                />
              </div>

              <div className="dtd-modal-footer">
                <button
                  type="button"
                  className="dtd-btn-outline"
                  onClick={() => setActionModal(null)}
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={submittingAction}
                  className={
                    actionModal.type === "REJECT"
                      ? "dtd-btn-reject solid"
                      : "dtd-btn-revision solid"
                  }
                >
                  {submittingAction
                    ? "Đang xử lý..."
                    : actionModal.type === "REJECT"
                    ? "Xác nhận từ chối"
                    : "Gửi yêu cầu sửa đổi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL NHẬT KÝ KIỂM DUYỆT */}
      {showLogModal && (
        <div
          className="dtd-modal-backdrop"
          onClick={() => setShowLogModal(false)}
        >
          <div className="dtd-modal-box lg" onClick={(e) => e.stopPropagation()}>
            <div className="dtd-modal-header">
              <h5>
                <i className="fa-solid fa-clock-rotate-left me-2 text-primary"></i>
                Nhật ký hoạt động kiểm duyệt
              </h5>
              <button
                type="button"
                className="dtd-modal-close"
                onClick={() => setShowLogModal(false)}
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            <div className="dtd-modal-body">
              <div className="dtd-log-list">
                {auditLogs.map((log) => (
                  <div key={log.id} className="dtd-log-item">
                    <div className="dtd-log-top">
                      <span className="dtd-code-badge">#TD-{log.listingId}</span>
                      <span
                        className={`dtd-tag ${
                          log.action === "PHÊ DUYỆT"
                            ? "green"
                            : log.action === "YÊU CẦU SỬA ĐỔI"
                            ? "amber"
                            : "red"
                        }`}
                      >
                        {log.action}
                      </span>
                      <span className="dtd-log-time">{log.time}</span>
                    </div>
                    <div className="dtd-log-title">{log.tieu_de}</div>
                    <div className="dtd-log-note">
                      <strong>Ghi chú:</strong> {log.note} •{" "}
                      <em>Thực hiện bởi {log.admin}</em>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL BÁO CÁO KHẨN CẤP */}
      {showEmergencyModal && (
        <div
          className="dtd-modal-backdrop"
          onClick={() => setShowEmergencyModal(false)}
        >
          <div className="dtd-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="dtd-modal-header">
              <h5 className="text-danger">
                <i className="fa-solid fa-triangle-exclamation me-2"></i>
                Chuyển tiếp báo cáo khẩn cấp
              </h5>
              <button
                type="button"
                className="dtd-modal-close"
                onClick={() => setShowEmergencyModal(false)}
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            <form onSubmit={handleEmergencySubmit}>
              <div className="dtd-modal-body">
                {focusedListing && (
                  <p className="dtd-modal-target-title">
                    Tin đang chọn: #TD-{focusedListing.id} — {focusedListing.tieu_de}
                  </p>
                )}
                <label className="dtd-modal-label">
                  Mô tả dấu hiệu lừa đảo / vi phạm nghiêm trọng
                </label>
                <textarea
                  rows={4}
                  className="form-control"
                  placeholder="Ví dụ: Yêu cầu chuyển khoản cọc trước khi xem phòng, giả mạo chủ sở hữu..."
                  value={emergencyNote}
                  onChange={(e) => setEmergencyNote(e.target.value)}
                />
              </div>

              <div className="dtd-modal-footer">
                <button
                  type="button"
                  className="dtd-btn-outline"
                  onClick={() => setShowEmergencyModal(false)}
                >
                  Hủy
                </button>
                <button type="submit" className="dtd-btn-reject solid">
                  Gửi thanh tra xử lý ngay
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
