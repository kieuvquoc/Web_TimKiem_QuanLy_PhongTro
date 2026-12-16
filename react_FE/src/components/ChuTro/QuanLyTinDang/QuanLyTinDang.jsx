import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import "./QuanLyTinDang.css";

const API_BASE = "http://127.0.0.1:8000/api";
const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=400&q=80";
const ITEMS_PER_PAGE = 3;
const MAX_IMAGES = 8;

const loaiPhongs = [
  { value: "PHONG_TRO", label: "Phòng trọ / Khép kín" },
  { value: "CHUNG_CU_MINI", label: "Chung cư mini" },
  { value: "NHA_NGUYEN_CAN", label: "Nhà nguyên căn" },
  { value: "KY_TUC_XA", label: "Ký túc xá" },
  { value: "CAN_HO_DICH_VU", label: "Căn hộ dịch vụ" },
];

const noiThats = [
  { value: "TRONG", label: "Trống" },
  { value: "CO_BAN", label: "Cơ bản" },
  { value: "DAY_DU", label: "Đầy đủ" },
  { value: "CAO_CAP", label: "Cao cấp" },
];

const formatListingCode = (id) => `#TD-${String(id).padStart(4, "0")}`;

const resolveImageUrl = (url) => {
  if (!url) return FALLBACK_IMAGE;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `http://127.0.0.1:8000/${url.replace(/^\/+/, "")}`;
};

const formatRelativeTime = (dateStr) => {
  if (!dateStr) return "Mới cập nhật";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "Mới cập nhật";
  const diffHours = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60));
  if (diffHours < 1) return "Vừa đăng";
  if (diffHours < 24) return `${diffHours} giờ trước`;
  return date.toLocaleDateString("vi-VN");
};

const getStatusInfo = (status) => {
  switch (status) {
    case "HIEN_THI":
      return {
        label: "Đã duyệt hiển thị",
        pillClass: "qltd-status-pill--approved",
        icon: "fa-solid fa-circle-check",
      };
    case "CHO_XU_LY":
      return {
        label: "Chờ Quản trị viên duyệt",
        pillClass: "qltd-status-pill--pending",
        icon: "fa-solid fa-hourglass-half",
      };
    case "TU_CHOI":
      return {
        label: "Bị từ chối",
        pillClass: "qltd-status-pill--rejected",
        icon: "fa-solid fa-circle-xmark",
      };
    default:
      return {
        label: "Đã ẩn / Hết phòng",
        pillClass: "qltd-status-pill--hidden",
        icon: "fa-solid fa-eye-slash",
      };
  }
};

export default function QuanLyTinDang() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedRoomId = searchParams.get("phong_tro_id");
  const token = localStorage.getItem("token");

  // Dữ liệu danh mục & người dùng từ BE
  const [userProfile, setUserProfile] = useState(null);
  const [listings, setListings] = useState([]);
  const [nhaTros, setNhaTros] = useState([]);
  const [houseListingMap, setHouseListingMap] = useState({});
  const [listTinhThanh, setListTinhThanh] = useState([]);
  const [listQuanHuyen, setListQuanHuyen] = useState([]);
  const [listPhuongXa, setListPhuongXa] = useState([]);
  const [listTienIch, setListTienIch] = useState([]);
  const [roomsForLink, setRoomsForLink] = useState([]);

  // Bộ lọc & phân trang
  const [selectedHouseId, setSelectedHouseId] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchText, setSearchText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [loadingList, setLoadingList] = useState(true);
  const [hasAvailableRooms, setHasAvailableRooms] = useState(null);

  // Trạng thái form: "edit" | "create"
  const [editorMode, setEditorMode] = useState("edit");
  const [selectedListingId, setSelectedListingId] = useState(null);

  // Các trường dữ liệu tin đăng
  const [tieuDe, setTieuDe] = useState("");
  const [loaiPhong, setLoaiPhong] = useState("PHONG_TRO");
  const [dienTichMin, setDienTichMin] = useState("");
  const [giaThueMin, setGiaThueMin] = useState("");
  const [tinhTrangNoiThat, setTinhTrangNoiThat] = useState("CO_BAN");
  const [diaChiChiTiet, setDiaChiChiTiet] = useState("");
  const [selectedTinhThanhId, setSelectedTinhThanhId] = useState("");
  const [selectedQuanHuyenId, setSelectedQuanHuyenId] = useState("");
  const [selectedPhuongXaId, setSelectedPhuongXaId] = useState("");
  const [selectedTienIchIds, setSelectedTienIchIds] = useState([]);
  const [moTa, setMoTa] = useState("");
  const [anhDaiDien, setAnhDaiDien] = useState("");
  const [galleryImages, setGalleryImages] = useState([]); // [{ id?, url_anh }]
  const [viDo, setViDo] = useState(16.0544);
  const [kinhDo, setKinhDo] = useState(108.2022);
  const [linkNhaTroId, setLinkNhaTroId] = useState("");
  const [linkPhongTroId, setLinkPhongTroId] = useState("");

  // Nhập URL ảnh phụ
  const [showAddImageInput, setShowAddImageInput] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [imageSubmitting, setImageSubmitting] = useState(false);

  // Thông báo & thao tác
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [previewListing, setPreviewListing] = useState(null);

  // Lấy Quận/Huyện theo Tỉnh/Thành
  const loadQuanHuyen = async (tinhId) => {
    if (!tinhId) {
      setListQuanHuyen([]);
      return [];
    }
    try {
      const res = await axios.get(`${API_BASE}/quan-huyen`, {
        params: { tinh_thanh_id: tinhId },
      });
      if (res.data.status === 1) {
        setListQuanHuyen(res.data.data);
        return res.data.data;
      }
    } catch (err) {
      console.error("Lỗi lấy Quận/Huyện:", err);
    }
    return [];
  };

  // Lấy Phường/Xã theo Quận/Huyện
  const loadPhuongXa = async (quanId) => {
    if (!quanId) {
      setListPhuongXa([]);
      return [];
    }
    try {
      const res = await axios.get(`${API_BASE}/phuong-xa`, {
        params: { quan_huyen_id: quanId },
      });
      if (res.data.status === 1) {
        setListPhuongXa(res.data.data);
        return res.data.data;
      }
    } catch (err) {
      console.error("Lỗi lấy Phường/Xã:", err);
    }
    return [];
  };

  // Đổ dữ liệu tin đăng vào form chỉnh sửa
  const populateFormFromListing = async (item) => {
    if (!item) return;
    setSelectedListingId(item.id);
    setEditorMode("edit");
    setTieuDe(item.tieu_de || "");
    setLoaiPhong(item.loai_phong || "PHONG_TRO");
    setDienTichMin(
      item.dien_tich_min !== null && item.dien_tich_min !== undefined
        ? String(Number(item.dien_tich_min))
        : ""
    );
    setGiaThueMin(
      item.gia_thue_min !== null && item.gia_thue_min !== undefined
        ? String(Number(item.gia_thue_min))
        : ""
    );
    setTinhTrangNoiThat(item.tinh_trang_noi_that || "CO_BAN");
    setDiaChiChiTiet(item.dia_chi_chi_tiet || "");
    setMoTa(item.mo_ta || "");
    setAnhDaiDien(item.anh_dai_dien || "");
    setGalleryImages(Array.isArray(item.hinh_anhs) ? item.hinh_anhs : []);
    setViDo(item.vi_do ? Number(item.vi_do) : 16.0544);
    setKinhDo(item.kinh_do ? Number(item.kinh_do) : 108.2022);
    setSelectedTienIchIds(
      Array.isArray(item.tien_ichs)
        ? item.tien_ichs.map((t) => Number(t.id))
        : []
    );
    setShowAddImageInput(false);
    setNewImageUrl("");

    const tinhId = item.tinh_thanh_id ? String(item.tinh_thanh_id) : "";
    const quanId = item.quan_huyen_id ? String(item.quan_huyen_id) : "";
    const phuongId = item.phuong_xa_id ? String(item.phuong_xa_id) : "";

    setSelectedTinhThanhId(tinhId);
    setSelectedQuanHuyenId(quanId);
    setSelectedPhuongXaId(phuongId);

    if (tinhId && quanId) {
      await Promise.all([loadQuanHuyen(tinhId), loadPhuongXa(quanId)]);
    } else if (tinhId) {
      setListPhuongXa([]);
      await loadQuanHuyen(tinhId);
    } else {
      setListQuanHuyen([]);
      setListPhuongXa([]);
    }
  };

  // Chuyển sang chế độ đăng tin mới
  const switchToCreateMode = () => {
    setEditorMode("create");
    setSelectedListingId(null);
    setTieuDe("");
    setLoaiPhong("PHONG_TRO");
    setDienTichMin("");
    setGiaThueMin("");
    setTinhTrangNoiThat("CO_BAN");
    setDiaChiChiTiet("");
    setSelectedTinhThanhId("");
    setSelectedQuanHuyenId("");
    setSelectedPhuongXaId("");
    setListQuanHuyen([]);
    setListPhuongXa([]);
    setSelectedTienIchIds([]);
    setMoTa("");
    setAnhDaiDien("");
    setGalleryImages([]);
    setViDo(16.0544);
    setKinhDo(108.2022);
    setLinkNhaTroId("");
    setLinkPhongTroId("");
    setRoomsForLink([]);
    setShowAddImageInput(false);
    setNewImageUrl("");
    setFeedback({ type: "", text: "" });
  };

  const populateFormFromRoom = async (room, house, rooms) => {
    switchToCreateMode();
    setLinkNhaTroId(String(house.id));
    setLinkPhongTroId(String(room.id));
    setRoomsForLink(rooms);
    setDiaChiChiTiet(house.dia_chi_chi_tiet || "");
    if (house.vi_do) setViDo(Number(house.vi_do));
    if (house.kinh_do) setKinhDo(Number(house.kinh_do));

    const tinhId = house.tinh_thanh_id ? String(house.tinh_thanh_id) : "";
    const quanId = house.quan_huyen_id ? String(house.quan_huyen_id) : "";
    const phuongId = house.phuong_xa_id ? String(house.phuong_xa_id) : "";
    setSelectedTinhThanhId(tinhId);
    setSelectedQuanHuyenId(quanId);
    setSelectedPhuongXaId(phuongId);

    if (tinhId && quanId) {
      await Promise.all([loadQuanHuyen(tinhId), loadPhuongXa(quanId)]);
    } else if (tinhId) {
      setListPhuongXa([]);
      await loadQuanHuyen(tinhId);
    }

    setTieuDe(`Cho thuê phòng ${room.ten_phong} tại ${house.ten_nha_tro}`);
    if (room.gia_thue) setGiaThueMin(String(Number(room.gia_thue)));
    if (room.dien_tich) setDienTichMin(String(Number(room.dien_tich)));
    if (room.tinh_trang_noi_that) {
      setTinhTrangNoiThat(room.tinh_trang_noi_that);
    }
    if (room.ghi_chu) setMoTa(room.ghi_chu);
    if (room.anh_dai_dien) setAnhDaiDien(room.anh_dai_dien);
    if (Array.isArray(room.tien_ich_ids)) {
      setSelectedTienIchIds(room.tien_ich_ids.map(Number));
    }
  };

  // Tải danh sách tin đăng + nhà trọ + mapping phòng từ BE
  const loadListingsAndHouses = async (preferSelectId = null, keepCreateMode = false) => {
    if (!token) return;
    setLoadingList(true);
    setHasAvailableRooms(null);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [listingsRes, housesRes] = await Promise.all([
        axios.post(`${API_BASE}/tin-dang/my-listings`, {}, { headers }),
        axios.get(`${API_BASE}/nha-tro`, { headers }),
      ]);

      let loadedListings = [];
      if (listingsRes.data.status === 1) {
        loadedListings = Array.isArray(listingsRes.data.data)
          ? [...listingsRes.data.data].sort((a, b) => Number(b.id) - Number(a.id))
          : [];
        setListings(loadedListings);
      }

      if (housesRes.data.status === 1) {
        const houses = Array.isArray(housesRes.data.data)
          ? housesRes.data.data
          : [];
        setNhaTros(houses);

        const roomResults = await Promise.all(
          houses.map((h) =>
            axios
              .get(`${API_BASE}/phong-tro`, {
                params: { nha_tro_id: h.id },
                headers,
              })
              .then((r) => ({
                houseId: String(h.id),
                rooms: r.data.status === 1 ? r.data.data : [],
              }))
              .catch(() => ({ houseId: String(h.id), rooms: [] }))
          )
        );
        setHasAvailableRooms(
          roomResults.some(({ rooms }) =>
            rooms.some((room) => !room.tin_dang_id)
          )
        );

        const map = {};
        roomResults.forEach(({ houseId, rooms }) => {
          map[houseId] = rooms
            .map((rm) => rm.tin_dang_id)
            .filter((id) => id !== null && id !== undefined)
            .map(Number);
        });
        setHouseListingMap(map);

        if (requestedRoomId) {
          const targetHouseRooms = roomResults.find(({ rooms }) =>
            rooms.some((room) => String(room.id) === requestedRoomId)
          );
          const targetRoom = targetHouseRooms?.rooms.find(
            (room) => String(room.id) === requestedRoomId
          );
          const targetHouse = houses.find(
            (house) => String(house.id) === targetHouseRooms?.houseId
          );
          if (targetRoom && !targetRoom.tin_dang_id && targetHouse) {
            await populateFormFromRoom(
              targetRoom,
              targetHouse,
              targetHouseRooms.rooms
            );
            return;
          }
        }
      }

      if (keepCreateMode && editorMode === "create" && !preferSelectId) {
        return;
      }

      if (loadedListings.length > 0) {
        const targetId = preferSelectId ?? selectedListingId;
        const found = loadedListings.find((x) => Number(x.id) === Number(targetId));
        if (found) {
          await populateFormFromListing(found);
        } else {
          await populateFormFromListing(loadedListings[0]);
        }
      } else {
        switchToCreateMode();
      }
    } catch (err) {
      console.error("Lỗi lấy danh sách tin đăng:", err);
      setFeedback({
        type: "error",
        text: "Không thể tải danh sách tin đăng từ máy chủ.",
      });
    } finally {
      setLoadingList(false);
    }
  };

  // Tải danh mục Tỉnh/Thành, Tiện ích, Thông tin chủ trọ và Tin đăng khi mount
  useEffect(() => {
    let isMounted = true;

    axios
      .get(`${API_BASE}/tinh-thanh`)
      .then((res) => {
        if (isMounted && res.data.status === 1) {
          setListTinhThanh(res.data.data);
        }
      })
      .catch((err) => console.error("Lỗi lấy Tỉnh/Thành:", err));

    axios
      .get(`${API_BASE}/tien-ich`)
      .then((res) => {
        if (isMounted && res.data.status === 1) {
          setListTienIch(res.data.data);
        }
      })
      .catch((err) => console.error("Lỗi lấy danh sách Tiện ích:", err));

    if (!token) return () => { isMounted = false; };

    const headers = { Authorization: `Bearer ${token}` };

    axios
      .post(`${API_BASE}/user/profile`, {}, { headers })
      .then((res) => {
        if (isMounted && res.data.status === 1) {
          setUserProfile(res.data.data);
        }
      })
      .catch((err) => console.error("Lỗi lấy thông tin chủ trọ:", err));

    Promise.all([
      axios.post(`${API_BASE}/tin-dang/my-listings`, {}, { headers }),
      axios.get(`${API_BASE}/nha-tro`, { headers }),
    ])
      .then(async ([listingsRes, housesRes]) => {
        if (!isMounted) return;

        let loadedListings = [];
        if (listingsRes.data.status === 1) {
          loadedListings = Array.isArray(listingsRes.data.data)
            ? [...listingsRes.data.data].sort((a, b) => Number(b.id) - Number(a.id))
            : [];
          setListings(loadedListings);
        }

        if (housesRes.data.status === 1) {
          const houses = Array.isArray(housesRes.data.data)
            ? housesRes.data.data
            : [];
          setNhaTros(houses);

          const roomResults = await Promise.all(
            houses.map((h) =>
              axios
                .get(`${API_BASE}/phong-tro`, {
                  params: { nha_tro_id: h.id },
                  headers,
                })
                .then((r) => ({
                  houseId: String(h.id),
                  rooms: r.data.status === 1 ? r.data.data : [],
                }))
                .catch(() => ({ houseId: String(h.id), rooms: [] }))
            )
          );

          if (!isMounted) return;
          setHasAvailableRooms(
            roomResults.some(({ rooms }) =>
              rooms.some((room) => !room.tin_dang_id)
            )
          );
          const map = {};
          roomResults.forEach(({ houseId, rooms }) => {
            map[houseId] = rooms
              .map((rm) => rm.tin_dang_id)
              .filter((id) => id !== null && id !== undefined)
              .map(Number);
          });
          setHouseListingMap(map);

          if (requestedRoomId) {
              const targetHouseRooms = roomResults.find(({ rooms }) =>
                rooms.some((room) => String(room.id) === requestedRoomId)
              );
              const targetRoom = targetHouseRooms?.rooms.find(
                (room) => String(room.id) === requestedRoomId
              );
              const targetHouse = houses.find(
                (house) => String(house.id) === targetHouseRooms?.houseId
              );
              if (targetRoom && !targetRoom.tin_dang_id && targetHouse) {
                await populateFormFromRoom(
                  targetRoom,
                  targetHouse,
                  targetHouseRooms.rooms
                );
                return;
              }
          }
        }

        if (loadedListings.length > 0) {
          await populateFormFromListing(loadedListings[0]);
        } else {
          switchToCreateMode();
        }
      })
      .catch((err) => {
        console.error("Lỗi tải dữ liệu tin đăng:", err);
        if (isMounted) {
          setFeedback({
            type: "error",
            text: "Không thể tải danh sách tin đăng từ máy chủ.",
          });
        }
      })
      .finally(() => {
        if (isMounted) setLoadingList(false);
      });

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, requestedRoomId]);

  // Lọc tin đăng theo nhà trọ đang chọn
  const houseScopedListings =
    selectedHouseId === "ALL"
      ? listings
      : listings.filter((item) => {
          const linkedIds = houseListingMap[selectedHouseId] || [];
          const houseObj = nhaTros.find((h) => String(h.id) === selectedHouseId);
          return (
            linkedIds.includes(Number(item.id)) ||
            Boolean(
              houseObj &&
                item.dia_chi_chi_tiet &&
                houseObj.dia_chi_chi_tiet &&
                item.dia_chi_chi_tiet
                  .toLowerCase()
                  .includes(houseObj.dia_chi_chi_tiet.toLowerCase())
            )
          );
        });

  // Thống kê nhanh
  const stats = {
    total: houseScopedListings.length,
    visible: houseScopedListings.filter((i) => i.trang_thai === "HIEN_THI").length,
    pending: houseScopedListings.filter((i) => i.trang_thai === "CHO_XU_LY").length,
    hidden: houseScopedListings.filter(
      (i) => i.trang_thai === "AN_HIEN_THI" || i.trang_thai === "TU_CHOI"
    ).length,
  };

  // Lọc theo tab trạng thái và từ khóa tìm kiếm
  const filteredListings = houseScopedListings.filter((item) => {
    if (statusFilter === "HIEN_THI" && item.trang_thai !== "HIEN_THI") {
      return false;
    }
    if (statusFilter === "CHO_XU_LY" && item.trang_thai !== "CHO_XU_LY") {
      return false;
    }
    if (
      statusFilter === "AN" &&
      item.trang_thai !== "AN_HIEN_THI" &&
      item.trang_thai !== "TU_CHOI"
    ) {
      return false;
    }

    const q = searchText.trim().toLowerCase();
    if (!q) return true;

    const loaiLabel =
      loaiPhongs.find((o) => o.value === item.loai_phong)?.label || "";
    const code = formatListingCode(item.id).toLowerCase();
    return (
      (item.tieu_de || "").toLowerCase().includes(q) ||
      (item.dia_chi_chi_tiet || "").toLowerCase().includes(q) ||
      loaiLabel.toLowerCase().includes(q) ||
      String(item.gia_thue_min || "").includes(q) ||
      code.includes(q)
    );
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredListings.length / ITEMS_PER_PAGE)
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedListings = filteredListings.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const activeListing =
    listings.find((l) => Number(l.id) === Number(selectedListingId)) || null;

  // Chuỗi tóm tắt địa chỉ đang chọn
  const selectedPhuongXaName = listPhuongXa.find(
    (p) => String(p.id) === String(selectedPhuongXaId)
  )?.ten_xa;
  const selectedQuanHuyenName = listQuanHuyen.find(
    (q) => String(q.id) === String(selectedQuanHuyenId)
  )?.ten_quan;
  const selectedTinhThanhName = listTinhThanh.find(
    (t) => String(t.id) === String(selectedTinhThanhId)
  )?.ten_tinh;
  const locationSummary = [
    selectedPhuongXaName,
    selectedQuanHuyenName,
    selectedTinhThanhName,
  ]
    .filter(Boolean)
    .join(", ");

  // Kiểm tra hợp lệ form
  const isFormValid =
    tieuDe.trim().length > 0 &&
    loaiPhong !== "" &&
    giaThueMin !== "" &&
    Number(giaThueMin) >= 0 &&
    (dienTichMin === "" || Number(dienTichMin) >= 0) &&
    diaChiChiTiet.trim().length > 0 &&
    selectedTinhThanhId !== "" &&
    selectedQuanHuyenId !== "" &&
    selectedPhuongXaId !== "" &&
    tinhTrangNoiThat !== "" &&
    (editorMode !== "create" || linkPhongTroId !== "");

  // Danh sách ảnh hiển thị (ảnh bìa + ảnh phụ)
  const combinedImages = [];
  if (anhDaiDien) {
    combinedImages.push({ key: "cover", isCover: true, url_anh: anhDaiDien });
  }
  galleryImages.forEach((img, idx) => {
    combinedImages.push({
      key: img.id ? `img-${img.id}` : `pending-${idx}`,
      id: img.id || null,
      isCover: false,
      url_anh: img.url_anh,
    });
  });

  // Chọn Tỉnh/Thành
  const handleTinhThanhChange = (e) => {
    const val = e.target.value;
    setSelectedTinhThanhId(val);
    setSelectedQuanHuyenId("");
    setSelectedPhuongXaId("");
    setListQuanHuyen([]);
    setListPhuongXa([]);

    if (val) {
      axios
        .get(`${API_BASE}/quan-huyen`, { params: { tinh_thanh_id: val } })
        .then((res) => {
          if (res.data.status === 1) {
            setListQuanHuyen(res.data.data);
          }
        })
        .catch((err) => console.error("Lỗi lấy Quận/Huyện:", err));
    }
  };

  // Chọn Quận/Huyện
  const handleQuanHuyenChange = (e) => {
    const val = e.target.value;
    setSelectedQuanHuyenId(val);
    setSelectedPhuongXaId("");
    setListPhuongXa([]);

    if (val) {
      axios
        .get(`${API_BASE}/phuong-xa`, { params: { quan_huyen_id: val } })
        .then((res) => {
          if (res.data.status === 1) {
            setListPhuongXa(res.data.data);
          }
        })
        .catch((err) => console.error("Lỗi lấy Phường/Xã:", err));
    }
  };

  // Liên kết nhanh từ Nhà trọ / Phòng trọ ở chế độ thêm mới
  const handleLinkNhaTroChange = async (e) => {
    const houseId = e.target.value;
    setLinkNhaTroId(houseId);
    setLinkPhongTroId("");
    setRoomsForLink([]);
    if (!houseId) return;

    const house = nhaTros.find((h) => String(h.id) === String(houseId));
    if (house) {
      setDiaChiChiTiet(house.dia_chi_chi_tiet || "");
      if (house.vi_do) setViDo(Number(house.vi_do));
      if (house.kinh_do) setKinhDo(Number(house.kinh_do));

      const tId = house.tinh_thanh_id ? String(house.tinh_thanh_id) : "";
      const qId = house.quan_huyen_id ? String(house.quan_huyen_id) : "";
      const pId = house.phuong_xa_id ? String(house.phuong_xa_id) : "";
      setSelectedTinhThanhId(tId);
      setSelectedQuanHuyenId(qId);
      setSelectedPhuongXaId(pId);

      if (tId && qId) {
        await Promise.all([loadQuanHuyen(tId), loadPhuongXa(qId)]);
      } else if (tId) {
        setListPhuongXa([]);
        await loadQuanHuyen(tId);
      }
    }

    if (!token) return;
    try {
      const res = await axios.get(`${API_BASE}/phong-tro`, {
        params: { nha_tro_id: houseId },
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.status === 1) {
        setRoomsForLink(res.data.data || []);
      }
    } catch (err) {
      console.error("Lỗi lấy danh sách phòng trọ:", err);
    }
  };

  const handleLinkPhongTroChange = (e) => {
    const roomId = e.target.value;
    const room = roomsForLink.find((r) => String(r.id) === String(roomId));
    if (room && room.tin_dang_id) {
      alert("Phòng trọ đã được đăng tin trước đó rồi");
      setLinkPhongTroId("");
      return;
    }
    setLinkPhongTroId(roomId);
    if (!room) return;

    const house = nhaTros.find((h) => String(h.id) === String(linkNhaTroId));
    setTieuDe(
      `Cho thuê phòng ${room.ten_phong}${house ? ` tại ${house.ten_nha_tro}` : ""}`
    );
    if (room.gia_thue) setGiaThueMin(String(Number(room.gia_thue)));
    if (room.dien_tich) setDienTichMin(String(Number(room.dien_tich)));
    if (room.tinh_trang_noi_that) setTinhTrangNoiThat(room.tinh_trang_noi_that);
    if (room.ghi_chu) setMoTa(room.ghi_chu);
    if (room.anh_dai_dien) setAnhDaiDien(room.anh_dai_dien);
    if (Array.isArray(room.tien_ich_ids)) {
      setSelectedTienIchIds(room.tien_ich_ids.map(Number));
    }
  };

  // Chọn / bỏ chọn tiện ích
  const handleToggleAmenity = (id) => {
    const numId = Number(id);
    if (selectedTienIchIds.includes(numId)) {
      setSelectedTienIchIds(selectedTienIchIds.filter((item) => item !== numId));
    } else {
      setSelectedTienIchIds([...selectedTienIchIds, numId]);
    }
  };

  // Thêm hình ảnh (URL)
  const handleAddImageUrl = async () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (combinedImages.length >= MAX_IMAGES) {
      setFeedback({
        type: "error",
        text: `Tối đa ${MAX_IMAGES} hình ảnh cho mỗi tin đăng.`,
      });
      return;
    }

    if (!anhDaiDien) {
      setAnhDaiDien(trimmed);
      setNewImageUrl("");
      setShowAddImageInput(false);
      return;
    }

    if (editorMode === "edit" && selectedListingId) {
      setImageSubmitting(true);
      try {
        const res = await axios.post(
          `${API_BASE}/hinh-anh-tin-dang`,
          { tin_dang_id: selectedListingId, url_anh: trimmed },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.data.status === 1 && res.data.data) {
          const newImg = res.data.data;
          setGalleryImages((prev) => [...prev, newImg]);
          setListings((prev) =>
            prev.map((item) =>
              Number(item.id) === Number(selectedListingId)
                ? {
                    ...item,
                    hinh_anhs: [...(item.hinh_anhs || []), newImg],
                  }
                : item
            )
          );
          setNewImageUrl("");
          setShowAddImageInput(false);
        } else {
          setFeedback({
            type: "error",
            text: res.data.message || "Không thể thêm hình ảnh.",
          });
        }
      } catch (err) {
        setFeedback({
          type: "error",
          text:
            err.response?.data?.message ||
            "Không thể thêm hình ảnh. Kiểm tra lại đường dẫn ảnh.",
        });
      } finally {
        setImageSubmitting(false);
      }
    } else {
      setGalleryImages((prev) => [...prev, { url_anh: trimmed }]);
      setNewImageUrl("");
      setShowAddImageInput(false);
    }
  };

  // Xóa hình ảnh
  const handleRemoveImage = async (imgItem, idxInGallery) => {
    if (imgItem.isCover) {
      setAnhDaiDien("");
      return;
    }
    if (editorMode === "edit" && imgItem.id) {
      try {
        const res = await axios.delete(
          `${API_BASE}/hinh-anh-tin-dang/${imgItem.id}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.data.status === 1) {
          setGalleryImages((prev) => prev.filter((g) => g.id !== imgItem.id));
          setListings((prev) =>
            prev.map((item) =>
              Number(item.id) === Number(selectedListingId)
                ? {
                    ...item,
                    hinh_anhs: (item.hinh_anhs || []).filter(
                      (g) => g.id !== imgItem.id
                    ),
                  }
                : item
            )
          );
        }
      } catch (err) {
        setFeedback({
          type: "error",
          text: err.response?.data?.message || "Không thể xóa hình ảnh.",
        });
      }
    } else {
      setGalleryImages((prev) => prev.filter((_, i) => i !== idxInGallery));
    }
  };

  // Lưu tin đăng (Cập nhật hoặc Tạo mới)
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", text: "" });

    if (!token) {
      setFeedback({
        type: "error",
        text: "Phiên làm việc hết hạn hoặc bạn chưa đăng nhập.",
      });
      return;
    }

    if (editorMode === "create" && hasAvailableRooms === false) {
      setFeedback({
        type: "error",
        text: "Vui lòng thêm nhà trọ và phòng chưa đăng tin trong Quản lý phòng trọ trước.",
      });
      return;
    }

    if (editorMode === "create" && !linkPhongTroId) {
      setFeedback({
        type: "error",
        text: "Vui lòng chọn nhà trọ và phòng trọ cần đăng tin.",
      });
      return;
    }

    if (!isFormValid) {
      setFeedback({
        type: "error",
        text: "Vui lòng điền đầy đủ các trường bắt buộc (*) trước khi lưu.",
      });
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    setSaving(true);

    try {
      if (editorMode === "edit" && selectedListingId) {
        const payload = {
          id: selectedListingId,
          tieu_de: tieuDe.trim(),
          mo_ta: moTa,
          dia_chi_chi_tiet: diaChiChiTiet.trim(),
          tinh_thanh_id: String(selectedTinhThanhId),
          quan_huyen_id: String(selectedQuanHuyenId),
          phuong_xa_id: String(selectedPhuongXaId),
          gia_thue_min: Number(giaThueMin),
          dien_tich_min: dienTichMin !== "" ? Number(dienTichMin) : null,
          loai_phong: loaiPhong,
          tinh_trang_noi_that: tinhTrangNoiThat,
          anh_dai_dien: anhDaiDien || null,
          vi_do: viDo,
          kinh_do: kinhDo,
          ten_lien_he: userProfile?.ho_ten || null,
          so_dien_thoai_lien_he: userProfile?.so_dien_thoai || null,
          tien_ich_ids: selectedTienIchIds,
        };

        const res = await axios.put(`${API_BASE}/tin-dang`, payload, {
          headers,
        });

        if (res.data.status === 1) {
          setFeedback({
            type: "success",
            text: "Cập nhật tin đăng thành công! Tin sẽ được kiểm duyệt lại nếu có thay đổi.",
          });
          await loadListingsAndHouses(selectedListingId);
        } else {
          setFeedback({
            type: "error",
            text: res.data.message || "Cập nhật tin đăng thất bại.",
          });
        }
      } else {
        const payload = {
          tieu_de: tieuDe.trim(),
          mo_ta: moTa,
          dia_chi_chi_tiet: diaChiChiTiet.trim(),
          tinh_thanh_id: String(selectedTinhThanhId),
          quan_huyen_id: String(selectedQuanHuyenId),
          phuong_xa_id: String(selectedPhuongXaId),
          gia_thue_min: Number(giaThueMin),
          dien_tich_min: dienTichMin !== "" ? Number(dienTichMin) : null,
          loai_phong: loaiPhong,
          tinh_trang_noi_that: tinhTrangNoiThat,
          anh_dai_dien: anhDaiDien || null,
          vi_do: viDo,
          kinh_do: kinhDo,
          ten_lien_he: userProfile?.ho_ten || null,
          so_dien_thoai_lien_he: userProfile?.so_dien_thoai || null,
          tien_ich_ids: selectedTienIchIds,
          phong_tro_id: linkPhongTroId ? Number(linkPhongTroId) : null,
        };

        const res = await axios.post(`${API_BASE}/tin-dang`, payload, {
          headers,
        });

        if (res.data.status === 1 && res.data.data) {
          const newId = res.data.data.id;
          if (galleryImages.length > 0) {
            await Promise.all(
              galleryImages.map((img) =>
                axios
                  .post(
                    `${API_BASE}/hinh-anh-tin-dang`,
                    { tin_dang_id: newId, url_anh: img.url_anh },
                    { headers }
                  )
                  .catch(() => null)
              )
            );
          }

          setFeedback({
            type: "success",
            text: "Đăng tin mới thành công! Tin đăng đang chờ Quản trị viên duyệt.",
          });
          setEditorMode("edit");
          await loadListingsAndHouses(newId);
        } else {
          setFeedback({
            type: "error",
            text: res.data.message || "Thêm tin đăng thất bại.",
          });
        }
      }
    } catch (err) {
      console.error("Lỗi lưu tin đăng:", err);
      const errMsg =
        err.response?.data?.message ||
        "Có lỗi xảy ra khi lưu tin đăng. Vui lòng kiểm tra lại dữ liệu.";
      setFeedback({ type: "error", text: errMsg });
    } finally {
      setSaving(false);
    }
  };

  // Hủy thay đổi trên form
  const handleCancelForm = () => {
    setFeedback({ type: "", text: "" });
    if (editorMode === "edit" && activeListing) {
      populateFormFromListing(activeListing);
    } else if (listings.length > 0) {
      populateFormFromListing(listings[0]);
    } else {
      switchToCreateMode();
    }
  };

  // Mở banner xác nhận xóa ở cuối trang
  const requestDeleteListing = (item, e) => {
    e.stopPropagation();
    setDeleteTarget(item);
    setTimeout(() => {
      document.getElementById("qltd-delete-banner")?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }, 50);
  };

  // Xác nhận xóa vĩnh viễn tin đăng
  const handleConfirmDelete = async () => {
    if (!deleteTarget || !token) return;
    setDeleting(true);
    try {
      const res = await axios.delete(
        `${API_BASE}/tin-dang/${deleteTarget.id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.status === 1) {
        const deletedId = deleteTarget.id;
        setDeleteTarget(null);
        setFeedback({
          type: "success",
          text: `Đã xóa vĩnh viễn tin đăng ${formatListingCode(deletedId)}.`,
        });
        const remaining = listings.filter(
          (l) => Number(l.id) !== Number(deletedId)
        );
        setListings(remaining);
        if (Number(selectedListingId) === Number(deletedId)) {
          if (remaining.length > 0) {
            await populateFormFromListing(remaining[0]);
          } else {
            switchToCreateMode();
          }
        }
      } else {
        setFeedback({
          type: "error",
          text: res.data.message || "Không thể xóa tin đăng.",
        });
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Đã xảy ra lỗi khi xóa tin đăng.",
      });
    } finally {
      setDeleting(false);
    }
  };

  const contactPhoneDisplay =
    activeListing?.so_dien_thoai_lien_he ||
    userProfile?.so_dien_thoai ||
    "Theo tài khoản";

  return (
    <div className="qltd-page">
      <div className="qltd-container">
        {/* TOP SUMMARY & ACTIONS BAR */}
        <div className="qltd-topbar">
          <div className="qltd-topbar-left">
            <h1 className="qltd-title">Quản Lý Tin Đăng</h1>

            <div className="qltd-house-pill" title="Lọc tin đăng theo nhà trọ">
              <select
                className="qltd-house-select"
                value={selectedHouseId}
                onChange={(e) => {
                  setSelectedHouseId(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Tất cả nhà trọ</option>
                {nhaTros.map((house) => (
                  <option key={house.id} value={String(house.id)}>
                    {house.ten_nha_tro}
                  </option>
                ))}
              </select>
              <i className="fa-solid fa-chevron-down qltd-house-caret"></i>
            </div>

            <span className="qltd-divider-v d-none d-md-inline-block"></span>

            <div className="qltd-stats-inline">
              <span className="qltd-stat-item">
                Tổng cộng <strong>{stats.total}</strong> tin đăng
              </span>
              <span className="qltd-stat-item qltd-stat-item--green">
                <span className="qltd-dot qltd-dot--green"></span>
                <strong>{stats.visible}</strong> Đang hiển thị
              </span>
              <span className="qltd-stat-item qltd-stat-item--amber">
                <span className="qltd-dot qltd-dot--amber"></span>
                <strong>{stats.pending}</strong> Chờ kiểm duyệt
              </span>
              <span className="qltd-stat-item qltd-stat-item--muted">
                <strong>{stats.hidden}</strong> Đã ẩn / Từ chối
              </span>
            </div>
          </div>

          <div className="qltd-topbar-actions">
            <button
              type="button"
              className="qltd-btn-refresh"
              onClick={() => loadListingsAndHouses(null, true)}
              disabled={loadingList}
            >
              <i
                className={`fa-solid fa-rotate-right ${loadingList ? "fa-spin" : ""}`}
              ></i>
              Làm mới danh sách
            </button>

            <button
              type="button"
              className="qltd-btn-add-primary"
              onClick={switchToCreateMode}
            >
              <i className="fa-solid fa-plus"></i>
              Thêm Tin Đăng Mới
            </button>
          </div>
        </div>

        {hasAvailableRooms === false && (
          <div className="alert alert-warning d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mt-3">
            <div>
              <strong>
                {nhaTros.length === 0
                  ? "Bạn chưa có nhà trọ để đăng tin."
                  : "Bạn chưa có phòng chưa đăng tin để tạo tin mới."}
              </strong>
              <div className="small mt-1">
                Vui lòng bổ sung nhà trọ hoặc phòng trong mục Quản lý phòng trọ
                trước khi đăng tin.
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary flex-shrink-0"
              onClick={() => navigate("/chu-tro/quan-ly-phong-tro")}
            >
              Đi đến Quản lý phòng trọ
            </button>
          </div>
        )}

        {/* MAIN 2-COLUMN WORKSPACE */}
        <div className="qltd-workspace">
          {/* LEFT PANEL: LISTINGS LIST */}
          <div className="qltd-card qltd-list-panel">
            {/* Status Filter Tabs */}
            <div className="qltd-filter-tabs">
              <button
                type="button"
                className={`qltd-filter-tab ${statusFilter === "ALL" ? "active" : ""}`}
                onClick={() => {
                  setStatusFilter("ALL");
                  setCurrentPage(1);
                }}
              >
                Tất cả ({stats.total})
              </button>
              <button
                type="button"
                className={`qltd-filter-tab ${statusFilter === "HIEN_THI" ? "active" : ""}`}
                onClick={() => {
                  setStatusFilter("HIEN_THI");
                  setCurrentPage(1);
                }}
              >
                Đang hiển thị ({stats.visible})
              </button>
              <button
                type="button"
                className={`qltd-filter-tab ${statusFilter === "CHO_XU_LY" ? "active" : ""}`}
                onClick={() => {
                  setStatusFilter("CHO_XU_LY");
                  setCurrentPage(1);
                }}
              >
                Chờ duyệt ({stats.pending})
              </button>
              <button
                type="button"
                className={`qltd-filter-tab ${statusFilter === "AN" ? "active" : ""}`}
                onClick={() => {
                  setStatusFilter("AN");
                  setCurrentPage(1);
                }}
              >
                Đã ẩn ({stats.hidden})
              </button>
            </div>

            {/* Search Input */}
            <div className="qltd-search-wrap">
              <i className="fa-solid fa-magnifying-glass qltd-search-icon"></i>
              <input
                type="text"
                className="qltd-search-input"
                placeholder="Tìm kiếm theo tiêu đề, loại phòng hoặc giá..."
                value={searchText}
                onChange={(e) => {
                  setSearchText(e.target.value);
                  setCurrentPage(1);
                }}
              />
              {searchText && (
                <button
                  type="button"
                  className="qltd-search-clear"
                  onClick={() => {
                    setSearchText("");
                    setCurrentPage(1);
                  }}
                  aria-label="Xóa tìm kiếm"
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              )}
            </div>

            {/* Listing Cards Stack */}
            <div className="qltd-listing-stack">
              {loadingList ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Đang tải...</span>
                  </div>
                </div>
              ) : paginatedListings.length === 0 ? (
                <div className="text-center py-5 border rounded-3 bg-light">
                  <i className="fa-regular fa-folder-open fs-2 text-secondary mb-2"></i>
                  <p className="mb-1 fw-semibold text-secondary small">
                    Không có tin đăng nào phù hợp.
                  </p>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary mt-2"
                    onClick={switchToCreateMode}
                  >
                    + Đăng tin mới ngay
                  </button>
                </div>
              ) : (
                paginatedListings.map((item) => {
                  const isSelected =
                    editorMode === "edit" &&
                    Number(selectedListingId) === Number(item.id);
                  const statusInfo = getStatusInfo(item.trang_thai);

                  return (
                    <div
                      key={item.id}
                      className={`qltd-listing-item ${isSelected ? "selected" : ""}`}
                      onClick={() => {
                        setFeedback({ type: "", text: "" });
                        populateFormFromListing(item);
                      }}
                    >
                      <div className="qltd-item-main">
                        <img
                          src={resolveImageUrl(item.anh_dai_dien)}
                          alt={item.tieu_de}
                          className="qltd-item-thumb"
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_IMAGE;
                          }}
                        />

                        <div className="qltd-item-body">
                          <div className="qltd-item-top-meta">
                            <span className="qltd-code-badge">
                              {formatListingCode(item.id)}
                            </span>
                            <span className="qltd-item-metric">
                              {item.trang_thai === "HIEN_THI" ? (
                                <>
                                  <i className="fa-regular fa-eye"></i>
                                  {item.luot_danh_gia ?? 0} đánh giá
                                </>
                              ) : (
                                <>
                                  <i className="fa-regular fa-clock"></i>
                                  {formatRelativeTime(item.tao_luc)}
                                </>
                              )}
                            </span>
                          </div>

                          <h6 className="qltd-item-title" title={item.tieu_de}>
                            {item.tieu_de}
                          </h6>

                          <div className="qltd-item-price-row">
                            <span className="qltd-item-price">
                              {Number(item.gia_thue_min || 0).toLocaleString(
                                "vi-VN"
                              )}{" "}
                              <span>đ/tháng</span>
                            </span>
                            <span className="qltd-item-area">
                              {item.dien_tich_min
                                ? `${Number(item.dien_tich_min)} m²`
                                : "-- m²"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="qltd-item-footer">
                        <span
                          className={`qltd-status-pill ${statusInfo.pillClass}`}
                        >
                          <i className={statusInfo.icon}></i>
                          {statusInfo.label}
                        </span>

                        <div className="qltd-item-actions">
                          <button
                            type="button"
                            className="qltd-mini-btn"
                            title="Xem nhanh tin đăng"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewListing(item);
                            }}
                          >
                            <i className="fa-solid fa-arrow-up-right-from-square"></i>
                          </button>

                          <button
                            type="button"
                            className={`qltd-mini-btn ${
                              isSelected ? "qltd-mini-btn--edit-active" : ""
                            }`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setFeedback({ type: "", text: "" });
                              populateFormFromListing(item);
                            }}
                          >
                            <i className="fa-regular fa-pen-to-square"></i>
                            {isSelected ? "Chỉnh sửa" : "Sửa"}
                          </button>

                          <button
                            type="button"
                            className="qltd-mini-btn qltd-mini-btn--delete"
                            title="Xóa tin đăng"
                            onClick={(e) => requestDeleteListing(item, e)}
                          >
                            <i className="fa-regular fa-trash-can"></i>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Pagination Footer */}
            <div className="qltd-pagination">
              <span>
                Hiện {paginatedListings.length} / {filteredListings.length} bài
                đăng
              </span>

              <div className="qltd-page-buttons">
                <button
                  type="button"
                  className="qltd-page-btn"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  aria-label="Trang trước"
                >
                  <i className="fa-solid fa-chevron-left"></i>
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                  (page) => (
                    <button
                      key={page}
                      type="button"
                      className={`qltd-page-btn ${safePage === page ? "active" : ""}`}
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </button>
                  )
                )}
                <button
                  type="button"
                  className="qltd-page-btn"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  aria-label="Trang sau"
                >
                  <i className="fa-solid fa-chevron-right"></i>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT PANEL: EDIT / CREATE FORM */}
          <form
            className="qltd-card qltd-editor-panel"
            onSubmit={handleSubmitForm}
          >
            {/* Editor Header */}
            <div className="qltd-editor-header">
              <div>
                <div className="qltd-editor-title-row">
                  <h5>
                    {editorMode === "edit"
                      ? "Cập Nhật Thông Tin Tin Đăng"
                      : "Thêm Tin Đăng Phòng Trọ Mới"}
                  </h5>
                  {editorMode === "edit" && selectedListingId && (
                    <span className="qltd-code-badge">
                      {formatListingCode(selectedListingId)}
                    </span>
                  )}
                </div>
                <p className="qltd-editor-subtitle">
                  Liên kết trực tiếp qua màn hình quản lý bài đăng phòng trọ
                </p>
              </div>

              <div className="qltd-mode-switcher">
                <button
                  type="button"
                  className={`qltd-mode-btn ${editorMode === "edit" ? "active" : ""}`}
                  disabled={listings.length === 0}
                  onClick={() => {
                    if (activeListing) {
                      populateFormFromListing(activeListing);
                    } else if (listings.length > 0) {
                      populateFormFromListing(listings[0]);
                    }
                  }}
                >
                  Chỉnh sửa tin đang chọn
                </button>
                <button
                  type="button"
                  className={`qltd-mode-btn ${editorMode === "create" ? "active" : ""}`}
                  onClick={switchToCreateMode}
                >
                  Thêm tin đăng mới
                </button>
              </div>
            </div>

            {/* Feedback & Rejection Notice */}
            {feedback.text && (
              <div
                className={`alert py-2 px-3 mb-0 small fw-semibold ${
                  feedback.type === "success"
                    ? "alert-success"
                    : "alert-danger"
                }`}
              >
                <i
                  className={`me-2 ${
                    feedback.type === "success"
                      ? "fa-solid fa-circle-check"
                      : "fa-solid fa-circle-exclamation"
                  }`}
                ></i>
                {feedback.text}
              </div>
            )}

            {editorMode === "edit" &&
              activeListing?.trang_thai === "TU_CHOI" &&
              activeListing?.ly_do_tu_choi && (
                <div className="alert alert-warning py-2 px-3 mb-0 small">
                  <strong>Lý do bị từ chối:</strong>{" "}
                  {activeListing.ly_do_tu_choi}
                </div>
              )}

            {/* Liên kết nhanh từ Nhà trọ / Phòng trọ ở chế độ Thêm mới */}
            {editorMode === "create" && nhaTros.length > 0 && (
              <div className="qltd-room-link-box">
                <div className="qltd-form-group">
                  <label className="qltd-label">
                    <i className="fa-solid fa-link text-primary me-1"></i>
                    Chọn nhà trọ <span className="qltd-req">*</span>
                  </label>
                  <select
                    className="qltd-select"
                    value={linkNhaTroId}
                    onChange={handleLinkNhaTroChange}
                    required
                  >
                    <option value="">-- Chọn nhà trọ --</option>
                    {nhaTros.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.ten_nha_tro}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="qltd-form-group">
                  <label className="qltd-label">
                    Chọn phòng trọ <span className="qltd-req">*</span>
                  </label>
                  <select
                    className="qltd-select"
                    value={linkPhongTroId}
                    onChange={handleLinkPhongTroChange}
                    disabled={!linkNhaTroId}
                    required
                  >
                    <option value="">-- Chọn phòng trọ --</option>
                    {roomsForLink.map((p) => (
                      <option key={p.id} value={p.id} disabled={Boolean(p.tin_dang_id)}>
                        Phòng {p.ten_phong} (
                        {Number(p.gia_thue || 0).toLocaleString("vi-VN")}đ)
                        {p.tin_dang_id ? " - Đã có tin" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* 1. Tiêu đề bài đăng */}
            <div className="qltd-form-group">
              <div className="qltd-label-row">
                <label className="qltd-label" htmlFor="qltd-tieu-de">
                  Tiêu đề bài đăng <span className="qltd-req">*</span>
                </label>
                <span
                  className={
                    tieuDe.trim().length >= 10
                      ? "qltd-hint-valid"
                      : "qltd-hint-warn"
                  }
                >
                  {tieuDe.trim().length >= 10
                    ? "Độ chính xác hợp lệ"
                    : "Nên nhập tiêu đề rõ ràng (>= 10 ký tự)"}
                </span>
              </div>
              <input
                id="qltd-tieu-de"
                type="text"
                className="qltd-input fw-semibold"
                placeholder="Ví dụ: Phòng trọ khép kín gác lửng ĐH Bách Khoa & Sư Phạm"
                value={tieuDe}
                onChange={(e) => setTieuDe(e.target.value)}
                required
              />
            </div>

            {/* 2. Diện tích / Giá công khai / Tình trạng nội thất */}
            <div className="qltd-grid-4">
              <div className="qltd-form-group">
                <label className="qltd-label" htmlFor="qltd-dien-tich">
                  Diện tích sử dụng <span className="qltd-req">*</span>
                </label>
                <div className="qltd-input-suffix-wrap">
                  <input
                    id="qltd-dien-tich"
                    type="number"
                    min="0"
                    step="0.5"
                    className="qltd-input"
                    placeholder="25"
                    value={dienTichMin}
                    onChange={(e) => setDienTichMin(e.target.value)}
                  />
                  <span className="qltd-suffix">m²</span>
                </div>
              </div>

              <div className="qltd-form-group">
                <label className="qltd-label" htmlFor="qltd-gia-thue">
                  Giá công khai <span className="qltd-req">*</span>
                </label>
                <div className="qltd-input-suffix-wrap">
                  <input
                    id="qltd-gia-thue"
                    type="number"
                    min="0"
                    className="qltd-input qltd-input--price"
                    placeholder="2500000"
                    value={giaThueMin}
                    onChange={(e) => setGiaThueMin(e.target.value)}
                    required
                  />
                  <span className="qltd-suffix">VND</span>
                </div>
              </div>

              <div className="qltd-form-group">
                <label className="qltd-label" htmlFor="qltd-noi-that">
                  Tình trạng nội thất <span className="qltd-req">*</span>
                </label>
                <select
                  id="qltd-noi-that"
                  className="qltd-select"
                  value={tinhTrangNoiThat}
                  onChange={(e) => setTinhTrangNoiThat(e.target.value)}
                  required
                >
                  {noiThats.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 3. Địa chỉ chi tiết phòng trọ + Tỉnh / Quận / Phường */}
            <div className="qltd-form-group">
              <div className="qltd-label-row">
                <label className="qltd-label" htmlFor="qltd-dia-chi">
                  Địa chỉ chi tiết phòng trọ <span className="qltd-req">*</span>
                </label>
                {locationSummary && (
                  <span className="qltd-location-tag">
                    <i className="fa-solid fa-location-arrow"></i>
                    {locationSummary}
                  </span>
                )}
              </div>
              <div className="qltd-input-prefix-wrap">
                <i className="fa-solid fa-location-dot qltd-prefix-icon"></i>
                <input
                  id="qltd-dia-chi"
                  type="text"
                  className="qltd-input"
                  placeholder="Số nhà, tên đường, khu vực (ví dụ: K382/14 Tôn Đức Thắng...)"
                  value={diaChiChiTiet}
                  onChange={(e) => setDiaChiChiTiet(e.target.value)}
                  required
                />
              </div>

              <div className="qltd-grid-3 mt-1">
                <select
                  className="qltd-select"
                  value={selectedTinhThanhId}
                  onChange={handleTinhThanhChange}
                  required
                  aria-label="Tỉnh/Thành phố"
                >
                  <option value="">-- Tỉnh/Thành phố * --</option>
                  {listTinhThanh.map((t) => (
                    <option key={t.id} value={String(t.id)}>
                      {t.ten_tinh}
                    </option>
                  ))}
                </select>

                <select
                  className="qltd-select"
                  value={selectedQuanHuyenId}
                  onChange={handleQuanHuyenChange}
                  disabled={!selectedTinhThanhId}
                  required
                  aria-label="Quận/Huyện"
                >
                  <option value="">-- Quận/Huyện * --</option>
                  {listQuanHuyen.map((q) => (
                    <option key={q.id} value={String(q.id)}>
                      {q.ten_quan}
                    </option>
                  ))}
                </select>

                <select
                  className="qltd-select"
                  value={selectedPhuongXaId}
                  onChange={(e) => setSelectedPhuongXaId(e.target.value)}
                  disabled={!selectedQuanHuyenId}
                  required
                  aria-label="Phường/Xã"
                >
                  <option value="">-- Phường/Xã * --</option>
                  {listPhuongXa.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.ten_xa}
                    </option>
                  ))}
                </select>
              </div>

              {/* Meta info strip */}
              <div className="qltd-meta-strip">
                <span>
                  <i className="fa-solid fa-tag text-warning"></i>
                  Giá hiển thị:{" "}
                  <strong>
                    {giaThueMin
                      ? `${Number(giaThueMin).toLocaleString("vi-VN")}đ/tháng`
                      : "Chưa nhập"}
                  </strong>
                </span>
                <span>
                  <i className="fa-solid fa-phone text-primary"></i>
                  Liên hệ: <strong>{contactPhoneDisplay}</strong>
                </span>
                <span>
                  <i className="fa-solid fa-star text-success"></i>
                  Đánh giá:{" "}
                  <strong className="text-success">
                    {activeListing
                      ? `${activeListing.diem_danh_gia ?? 0}/5 (${activeListing.luot_danh_gia ?? 0} lượt)`
                      : "Tin mới"}
                  </strong>
                </span>
              </div>
            </div>

            {/* 4. Tiện ích sẵn có trong phòng */}
            <div className="qltd-form-group">
              <label className="qltd-label">Tiện ích sẵn có trong phòng</label>
              <div className="qltd-amenities-grid">
                {listTienIch.length > 0 ? (
                  listTienIch.map((item) => {
                    const isChecked = selectedTienIchIds.includes(
                      Number(item.id)
                    );
                    return (
                      <div
                        key={item.id}
                        role="checkbox"
                        aria-checked={isChecked}
                        tabIndex={0}
                        className={`qltd-amenity-chip ${isChecked ? "checked" : ""}`}
                        onClick={() => handleToggleAmenity(item.id)}
                        onKeyDown={(e) => {
                          if (e.key === " " || e.key === "Enter") {
                            e.preventDefault();
                            handleToggleAmenity(item.id);
                          }
                        }}
                      >
                        <span className="qltd-check-box">
                          {isChecked && <i className="fa-solid fa-check"></i>}
                        </span>
                        {item.bieu_tuong && (
                          <i className={`${item.bieu_tuong} text-muted`}></i>
                        )}
                        <span>{item.ten_tien_ich}</span>
                      </div>
                    );
                  })
                ) : (
                  <span className="text-muted small">
                    Đang tải danh sách tiện ích...
                  </span>
                )}
              </div>
            </div>

            {/* 5. Hình ảnh thực tế & Mô tả phòng */}
            <div className="qltd-grid-2">
              <div className="qltd-form-group">
                <div className="qltd-label-row">
                  <label className="qltd-label">
                    Hình ảnh thực tế ({combinedImages.length}/{MAX_IMAGES} ảnh){" "}
                    <span className="qltd-req">*</span>
                  </label>
                  <span className="text-muted" style={{ fontSize: "11.5px" }}>
                    JPG/PNG/URL
                  </span>
                </div>

                <div className="qltd-images-grid">
                  {combinedImages.map((imgItem, idx) => {
                    const galleryIdx = anhDaiDien ? idx - 1 : idx;
                    return (
                      <div key={imgItem.key} className="qltd-image-tile">
                        <img
                          src={resolveImageUrl(imgItem.url_anh)}
                          alt={`Ảnh phòng ${idx + 1}`}
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_IMAGE;
                          }}
                        />
                        {imgItem.isCover && (
                          <span className="qltd-image-cover-badge">Ảnh bìa</span>
                        )}
                        <button
                          type="button"
                          className="qltd-image-remove"
                          title="Xóa ảnh này"
                          onClick={() =>
                            handleRemoveImage(imgItem, galleryIdx)
                          }
                        >
                          <i className="fa-solid fa-xmark"></i>
                        </button>
                      </div>
                    );
                  })}

                  {combinedImages.length < MAX_IMAGES && (
                    <button
                      type="button"
                      className="qltd-image-add-btn"
                      onClick={() => setShowAddImageInput((prev) => !prev)}
                    >
                      <i className="fa-regular fa-image fs-6"></i>
                      <span>+ Thêm</span>
                    </button>
                  )}
                </div>

                {showAddImageInput && (
                  <div className="qltd-add-img-inline">
                    <input
                      type="url"
                      className="qltd-input"
                      placeholder="Dán URL hình ảnh (https://...)"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddImageUrl();
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-sm btn-primary text-nowrap"
                      disabled={imageSubmitting || !newImageUrl.trim()}
                      onClick={handleAddImageUrl}
                    >
                      {imageSubmitting ? "Đang thêm..." : "Thêm ảnh"}
                    </button>
                  </div>
                )}
              </div>

              <div className="qltd-form-group">
                <label className="qltd-label" htmlFor="qltd-mo-ta">
                  Mô tả phòng & nội quy dãy trọ
                </label>
                <textarea
                  id="qltd-mo-ta"
                  className="qltd-textarea"
                  rows={5}
                  placeholder="- Mô tả vị trí, khoảng cách trường học&#10;- Tiện nghi phòng, giờ giấc, an ninh..."
                  value={moTa}
                  onChange={(e) => setMoTa(e.target.value)}
                />
              </div>
            </div>

            {/* Editor Footer */}
            <div className="qltd-editor-footer">
              <div className="qltd-validation-status">
                <i
                  className={`fa-solid ${
                    isFormValid
                      ? "fa-circle-check text-primary"
                      : "fa-circle-exclamation text-warning"
                  }`}
                ></i>
                <span>
                  {isFormValid
                    ? "Trường bắt buộc & giá niêm yết đúng quy chuẩn."
                    : "Vui lòng hoàn thành đầy đủ các trường bắt buộc (*)."}
                </span>
                <span
                  className={`qltd-valid-badge ${
                    isFormValid ? "" : "qltd-valid-badge--warn"
                  }`}
                >
                  {isFormValid ? "Hợp lệ 100%" : "Chưa đủ thông tin"}
                </span>
              </div>

              <div className="qltd-footer-buttons">
                <button
                  type="button"
                  className="qltd-btn-cancel"
                  onClick={handleCancelForm}
                >
                  Hủy thao tác
                </button>
                <button
                  type="submit"
                  className="qltd-btn-save"
                  disabled={
                    saving ||
                    (editorMode === "create" && hasAvailableRooms === false)
                  }
                >
                  <i className="fa-solid fa-floppy-disk"></i>
                  {saving
                    ? "Đang xử lý..."
                    : editorMode === "edit"
                      ? "Lưu & Cập Nhật Tin"
                      : "Đăng Tin Mới"}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* BOTTOM DELETE CONFIRMATION BANNER */}
        {deleteTarget && (
          <div id="qltd-delete-banner" className="qltd-delete-banner">
            <div className="qltd-delete-banner-text">
              <i className="fa-solid fa-triangle-exclamation text-danger fs-5"></i>
              <span>
                <strong>Xác nhận xóa:</strong> Bạn có chắc chắn muốn xóa vĩnh
                viễn tin đăng{" "}
                <strong>{formatListingCode(deleteTarget.id)}</strong> (
                {deleteTarget.tieu_de})?
              </span>
            </div>

            <div className="qltd-delete-banner-actions">
              <button
                type="button"
                className="qltd-btn-delete-abort"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                className="qltd-btn-delete-confirm"
                onClick={handleConfirmDelete}
                disabled={deleting}
              >
                <i className="fa-solid fa-trash-can"></i>
                {deleting ? "Đang xóa..." : "Xác nhận Xóa Vĩnh Viễn"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* QUICK PREVIEW MODAL */}
      {previewListing && (
        <div
          className="qltd-modal-overlay"
          onClick={() => setPreviewListing(null)}
        >
          <div
            className="qltd-modal-box p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex justify-content-between align-items-start mb-3">
              <div>
                <span className="qltd-code-badge me-2">
                  {formatListingCode(previewListing.id)}
                </span>
                <span
                  className={`qltd-status-pill ${getStatusInfo(previewListing.trang_thai).pillClass}`}
                >
                  <i
                    className={getStatusInfo(previewListing.trang_thai).icon}
                  ></i>
                  {getStatusInfo(previewListing.trang_thai).label}
                </span>
                <h5 className="fw-bold mt-2 mb-0">{previewListing.tieu_de}</h5>
              </div>
              <button
                type="button"
                className="btn-close"
                onClick={() => setPreviewListing(null)}
                aria-label="Đóng"
              ></button>
            </div>

            <img
              src={resolveImageUrl(previewListing.anh_dai_dien)}
              alt={previewListing.tieu_de}
              className="w-100 rounded-3 mb-3"
              style={{ maxHeight: "260px", objectFit: "cover" }}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_IMAGE;
              }}
            />

            <div className="row g-2 mb-3 small">
              <div className="col-sm-6">
                <strong>Giá thuê:</strong>{" "}
                <span className="text-primary fw-bold">
                  {Number(previewListing.gia_thue_min || 0).toLocaleString(
                    "vi-VN"
                  )}{" "}
                  đ/tháng
                </span>
              </div>
              <div className="col-sm-6">
                <strong>Diện tích:</strong>{" "}
                {previewListing.dien_tich_min
                  ? `${Number(previewListing.dien_tich_min)} m²`
                  : "Chưa cập nhật"}
              </div>
              <div className="col-12">
                <strong>Địa chỉ:</strong> {previewListing.dia_chi_chi_tiet}
                {previewListing.phuong_xa?.ten_xa
                  ? `, ${previewListing.phuong_xa.ten_xa}`
                  : ""}
                {previewListing.quan_huyen?.ten_quan
                  ? `, ${previewListing.quan_huyen.ten_quan}`
                  : ""}
                {previewListing.tinh_thanh?.ten_tinh
                  ? `, ${previewListing.tinh_thanh.ten_tinh}`
                  : ""}
              </div>
            </div>

            {previewListing.mo_ta && (
              <div className="p-3 bg-light rounded-3 small mb-3">
                <strong>Mô tả chi tiết:</strong>
                <p className="mb-0 mt-1" style={{ whiteSpace: "pre-line" }}>
                  {previewListing.mo_ta}
                </p>
              </div>
            )}

            <div className="d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => setPreviewListing(null)}
              >
                Đóng
              </button>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => {
                  const target = previewListing;
                  setPreviewListing(null);
                  populateFormFromListing(target);
                }}
              >
                <i className="fa-regular fa-pen-to-square me-1"></i>
                Chỉnh sửa tin này
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
