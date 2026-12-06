// import { useState, useEffect, useMemo, useCallback, useRef } from "react";
// import axios from "axios";
// import "./QuanLyTinDang.css";

// const API_BASE = "http://127.0.0.1:8000/api";
// const FALLBACK_IMAGE =
//   "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=400&q=80";
// const ITEMS_PER_PAGE = 3;
// const MAX_IMAGES = 8;

// const LOAI_PHONG_OPTIONS = [
//   { value: "PHONG_TRO", label: "Phòng trọ / Khép kín" },
//   { value: "CHUNG_CU_MINI", label: "Chung cư mini" },
//   { value: "NHA_NGUYEN_CAN", label: "Nhà nguyên căn" },
//   { value: "KY_TUC_XA", label: "Ký túc xá" },
//   { value: "CAN_HO_DICH_VU", label: "Căn hộ dịch vụ" },
// ];

// const NOI_THAT_OPTIONS = [
//   { value: "TRONG", label: "Trống" },
//   { value: "CO_BAN", label: "Cơ bản" },
//   { value: "DAY_DU", label: "Đầy đủ" },
//   { value: "CAO_CAP", label: "Cao cấp" },
// ];

// const formatListingCode = (id) => `#TD-${String(id).padStart(4, "0")}`;

// const resolveImageUrl = (url) => {
//   if (!url) return FALLBACK_IMAGE;
//   if (url.startsWith("http://") || url.startsWith("https://")) return url;
//   return `http://127.0.0.1:8000/${url.replace(/^\/+/, "")}`;
// };

// const formatRelativeTime = (dateStr) => {
//   if (!dateStr) return "Mới cập nhật";
//   const date = new Date(dateStr);
//   if (Number.isNaN(date.getTime())) return "Mới cập nhật";
//   const diffHours = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60));
//   if (diffHours < 1) return "Vừa đăng";
//   if (diffHours < 24) return `${diffHours} giờ trước`;
//   return date.toLocaleDateString("vi-VN");
// };

// const getStatusInfo = (status) => {
//   switch (status) {
//     case "HIEN_THI":
//       return {
//         label: "Đã duyệt hiển thị",
//         pillClass: "qltd-status-pill--approved",
//         icon: "fa-solid fa-circle-check",
//       };
//     case "CHO_XU_LY":
//       return {
//         label: "Chờ Quản trị viên duyệt",
//         pillClass: "qltd-status-pill--pending",
//         icon: "fa-solid fa-hourglass-half",
//       };
//     case "TU_CHOI":
//       return {
//         label: "Bị từ chối",
//         pillClass: "qltd-status-pill--rejected",
//         icon: "fa-solid fa-circle-xmark",
//       };
//     default:
//       return {
//         label: "Đã ẩn / Hết phòng",
//         pillClass: "qltd-status-pill--hidden",
//         icon: "fa-solid fa-eye-slash",
//       };
//   }
// };

// export default function QuanLyTinDang() {
//   const token = localStorage.getItem("token") || "";
//   const deleteBannerRef = useRef(null);

//   // Master data
//   const [listings, setListings] = useState([]);
//   const [nhaTros, setNhaTros] = useState([]);
//   const [houseListingMap, setHouseListingMap] = useState({});
//   const [listTinhThanh, setListTinhThanh] = useState([]);
//   const [listQuanHuyen, setListQuanHuyen] = useState([]);
//   const [listPhuongXa, setListPhuongXa] = useState([]);
//   const [listTienIch, setListTienIch] = useState([]);
//   const [roomsForLink, setRoomsForLink] = useState([]);

//   // Filter & pagination
//   const [selectedHouseId, setSelectedHouseId] = useState("ALL");
//   const [statusFilter, setStatusFilter] = useState("ALL");
//   const [searchText, setSearchText] = useState("");
//   const [currentPage, setCurrentPage] = useState(1);
//   const [loadingList, setLoadingList] = useState(false);

//   // Editor state: "edit" | "create"
//   const [editorMode, setEditorMode] = useState("edit");
//   const [selectedListingId, setSelectedListingId] = useState(null);

//   // Form fields
//   const [tieuDe, setTieuDe] = useState("");
//   const [loaiPhong, setLoaiPhong] = useState("PHONG_TRO");
//   const [dienTichMin, setDienTichMin] = useState("");
//   const [giaThueMin, setGiaThueMin] = useState("");
//   const [tinhTrangNoiThat, setTinhTrangNoiThat] = useState("CO_BAN");
//   const [diaChiChiTiet, setDiaChiChiTiet] = useState("");
//   const [selectedTinhThanhId, setSelectedTinhThanhId] = useState("");
//   const [selectedQuanHuyenId, setSelectedQuanHuyenId] = useState("");
//   const [selectedPhuongXaId, setSelectedPhuongXaId] = useState("");
//   const [selectedTienIchIds, setSelectedTienIchIds] = useState([]);
//   const [moTa, setMoTa] = useState("");
//   const [anhDaiDien, setAnhDaiDien] = useState("");
//   const [galleryImages, setGalleryImages] = useState([]); // [{ id?, url_anh }]
//   const [linkNhaTroId, setLinkNhaTroId] = useState("");
//   const [linkPhongTroId, setLinkPhongTroId] = useState("");

//   // Image inline input
//   const [showAddImageInput, setShowAddImageInput] = useState(false);
//   const [newImageUrl, setNewImageUrl] = useState("");
//   const [imageSubmitting, setImageSubmitting] = useState(false);

//   // Feedback & actions
//   const [saving, setSaving] = useState(false);
//   const [feedback, setFeedback] = useState({ type: "", text: "" });
//   const [deleteTarget, setDeleteTarget] = useState(null);
//   const [deleting, setDeleting] = useState(false);
//   const [previewListing, setPreviewListing] = useState(null);

//   const authHeaders = useMemo(
//     () => ({ Authorization: `Bearer ${token}` }),
//     [token]
//   );

//   // Cascade location loaders
//   const loadQuanHuyen = useCallback(async (tinhId) => {
//     if (!tinhId) {
//       setListQuanHuyen([]);
//       return [];
//     }
//     try {
//       const res = await axios.get(`${API_BASE}/quan-huyen`, {
//         params: { tinh_thanh_id: tinhId },
//       });
//       if (res.data.status === 1) {
//         setListQuanHuyen(res.data.data);
//         return res.data.data;
//       }
//     } catch (err) {
//       console.error("Lỗi tải Quận/Huyện:", err);
//     }
//     return [];
//   }, []);

//   const loadPhuongXa = useCallback(async (quanId) => {
//     if (!quanId) {
//       setListPhuongXa([]);
//       return [];
//     }
//     try {
//       const res = await axios.get(`${API_BASE}/phuong-xa`, {
//         params: { quan_huyen_id: quanId },
//       });
//       if (res.data.status === 1) {
//         setListPhuongXa(res.data.data);
//         return res.data.data;
//       }
//     } catch (err) {
//       console.error("Lỗi tải Phường/Xã:", err);
//     }
//     return [];
//   }, []);

//   // Populate editor form from a listing object
//   const populateFormFromListing = useCallback(
//     async (item) => {
//       if (!item) return;
//       setSelectedListingId(item.id);
//       setEditorMode("edit");
//       setTieuDe(item.tieu_de || "");
//       setLoaiPhong(item.loai_phong || "PHONG_TRO");
//       setDienTichMin(
//         item.dien_tich_min !== null && item.dien_tich_min !== undefined
//           ? String(Number(item.dien_tich_min))
//           : ""
//       );
//       setGiaThueMin(
//         item.gia_thue_min !== null && item.gia_thue_min !== undefined
//           ? String(Number(item.gia_thue_min))
//           : ""
//       );
//       setTinhTrangNoiThat(item.tinh_trang_noi_that || "CO_BAN");
//       setDiaChiChiTiet(item.dia_chi_chi_tiet || "");
//       setMoTa(item.mo_ta || "");
//       setAnhDaiDien(item.anh_dai_dien || "");
//       setGalleryImages(Array.isArray(item.hinh_anhs) ? item.hinh_anhs : []);
//       setSelectedTienIchIds(
//         Array.isArray(item.tien_ichs)
//           ? item.tien_ichs.map((t) => Number(t.id))
//           : []
//       );
//       setShowAddImageInput(false);
//       setNewImageUrl("");

//       const tinhId = item.tinh_thanh_id ? String(item.tinh_thanh_id) : "";
//       const quanId = item.quan_huyen_id ? String(item.quan_huyen_id) : "";
//       const phuongId = item.phuong_xa_id ? String(item.phuong_xa_id) : "";

//       setSelectedTinhThanhId(tinhId);
//       if (tinhId) {
//         await loadQuanHuyen(tinhId);
//         setSelectedQuanHuyenId(quanId);
//         if (quanId) {
//           await loadPhuongXa(quanId);
//           setSelectedPhuongXaId(phuongId);
//         } else {
//           setListPhuongXa([]);
//           setSelectedPhuongXaId("");
//         }
//       } else {
//         setListQuanHuyen([]);
//         setListPhuongXa([]);
//         setSelectedQuanHuyenId("");
//         setSelectedPhuongXaId("");
//       }
//     },
//     [loadQuanHuyen, loadPhuongXa]
//   );

//   // Reset form for create mode
//   const switchToCreateMode = useCallback(() => {
//     setEditorMode("create");
//     setSelectedListingId(null);
//     setTieuDe("");
//     setLoaiPhong("PHONG_TRO");
//     setDienTichMin("");
//     setGiaThueMin("");
//     setTinhTrangNoiThat("CO_BAN");
//     setDiaChiChiTiet("");
//     setSelectedTinhThanhId("");
//     setSelectedQuanHuyenId("");
//     setSelectedPhuongXaId("");
//     setListQuanHuyen([]);
//     setListPhuongXa([]);
//     setSelectedTienIchIds([]);
//     setMoTa("");
//     setAnhDaiDien("");
//     setGalleryImages([]);
//     setLinkNhaTroId("");
//     setLinkPhongTroId("");
//     setRoomsForLink([]);
//     setShowAddImageInput(false);
//     setNewImageUrl("");
//     setFeedback({ type: "", text: "" });
//   }, []);

//   // Fetch my listings + houses
//   const fetchListingsAndHouses = useCallback(
//     async (preferSelectId = null) => {
//       if (!token) return;
//       setLoadingList(true);
//       try {
//         const [listingsRes, housesRes] = await Promise.all([
//           axios.post(
//             `${API_BASE}/tin-dang/my-listings`,
//             {},
//             { headers: authHeaders }
//           ),
//           axios.get(`${API_BASE}/nha-tro`, { headers: authHeaders }),
//         ]);

//         let loadedListings = [];
//         if (listingsRes.data.status === 1) {
//           loadedListings = Array.isArray(listingsRes.data.data)
//             ? listingsRes.data.data
//             : [];
//           setListings(loadedListings);
//         }

//         if (housesRes.data.status === 1) {
//           const houses = Array.isArray(housesRes.data.data)
//             ? housesRes.data.data
//             : [];
//           setNhaTros(houses);

//           // Map nha_tro_id -> Set of tin_dang_id from rooms
//           const roomResults = await Promise.all(
//             houses.map((h) =>
//               axios
//                 .get(`${API_BASE}/phong-tro`, {
//                   params: { nha_tro_id: h.id },
//                   headers: authHeaders,
//                 })
//                 .then((r) => ({
//                   houseId: String(h.id),
//                   rooms: r.data.status === 1 ? r.data.data : [],
//                 }))
//                 .catch(() => ({ houseId: String(h.id), rooms: [] }))
//             )
//           );
//           const map = {};
//           roomResults.forEach(({ houseId, rooms }) => {
//             map[houseId] = rooms
//               .map((rm) => rm.tin_dang_id)
//               .filter((id) => id !== null && id !== undefined);
//           });
//           setHouseListingMap(map);
//         }

//         if (loadedListings.length > 0) {
//           const targetId = preferSelectId ?? selectedListingId;
//           const found = loadedListings.find((x) => x.id === targetId);
//           if (found) {
//             await populateFormFromListing(found);
//           } else if (editorMode === "edit" || !targetId) {
//             await populateFormFromListing(loadedListings[0]);
//           }
//         } else {
//           switchToCreateMode();
//         }
//       } catch (err) {
//         console.error("Lỗi tải danh sách tin đăng:", err);
//         setFeedback({
//           type: "error",
//           text: "Không thể tải danh sách tin đăng từ máy chủ.",
//         });
//       } finally {
//         setLoadingList(false);
//       }
//     },
//     [
//       token,
//       authHeaders,
//       selectedListingId,
//       editorMode,
//       populateFormFromListing,
//       switchToCreateMode,
//     ]
//   );

//   // Initial load of static options + listings
//   useEffect(() => {
//     let mounted = true;
//     const init = async () => {
//       try {
//         const [tinhRes, tienIchRes] = await Promise.all([
//           axios.get(`${API_BASE}/tinh-thanh`),
//           axios.get(`${API_BASE}/tien-ich`),
//         ]);
//         if (!mounted) return;
//         if (tinhRes.data.status === 1) setListTinhThanh(tinhRes.data.data);
//         if (tienIchRes.data.status === 1) setListTienIch(tienIchRes.data.data);
//       } catch (err) {
//         console.error("Lỗi tải danh mục:", err);
//       }
//       if (mounted) {
//         await fetchListingsAndHouses();
//       }
//     };
//     init();
//     return () => {
//       mounted = false;
//     };
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, []);

//   // Listings scoped by selected house pill
//   const houseScopedListings = useMemo(() => {
//     if (selectedHouseId === "ALL") return listings;
//     const linkedIds = houseListingMap[selectedHouseId] || [];
//     const houseObj = nhaTros.find((h) => String(h.id) === selectedHouseId);
//     return listings.filter(
//       (item) =>
//         linkedIds.includes(item.id) ||
//         (houseObj &&
//           item.dia_chi_chi_tiet &&
//           houseObj.dia_chi_chi_tiet &&
//           item.dia_chi_chi_tiet
//             .toLowerCase()
//             .includes(houseObj.dia_chi_chi_tiet.toLowerCase()))
//     );
//   }, [listings, selectedHouseId, houseListingMap, nhaTros]);

//   // Summary counters
//   const stats = useMemo(() => {
//     const total = houseScopedListings.length;
//     const visible = houseScopedListings.filter(
//       (i) => i.trang_thai === "HIEN_THI"
//     ).length;
//     const pending = houseScopedListings.filter(
//       (i) => i.trang_thai === "CHO_XU_LY"
//     ).length;
//     const hidden = houseScopedListings.filter(
//       (i) => i.trang_thai === "AN_HIEN_THI" || i.trang_thai === "TU_CHOI"
//     ).length;
//     return { total, visible, pending, hidden };
//   }, [houseScopedListings]);

//   // Filtered listings (status tab + search query)
//   const filteredListings = useMemo(() => {
//     let result = [...houseScopedListings];

//     if (statusFilter === "HIEN_THI") {
//       result = result.filter((i) => i.trang_thai === "HIEN_THI");
//     } else if (statusFilter === "CHO_XU_LY") {
//       result = result.filter((i) => i.trang_thai === "CHO_XU_LY");
//     } else if (statusFilter === "AN") {
//       result = result.filter(
//         (i) => i.trang_thai === "AN_HIEN_THI" || i.trang_thai === "TU_CHOI"
//       );
//     }

//     const q = searchText.trim().toLowerCase();
//     if (q) {
//       result = result.filter((item) => {
//         const loaiLabel =
//           LOAI_PHONG_OPTIONS.find((o) => o.value === item.loai_phong)?.label ||
//           "";
//         const code = formatListingCode(item.id).toLowerCase();
//         return (
//           (item.tieu_de || "").toLowerCase().includes(q) ||
//           (item.dia_chi_chi_tiet || "").toLowerCase().includes(q) ||
//           loaiLabel.toLowerCase().includes(q) ||
//           String(item.gia_thue_min || "").includes(q) ||
//           code.includes(q)
//         );
//       });
//     }

//     return result;
//   }, [houseScopedListings, statusFilter, searchText]);

//   const totalPages = Math.max(
//     1,
//     Math.ceil(filteredListings.length / ITEMS_PER_PAGE)
//   );
//   const safePage = Math.min(currentPage, totalPages);
//   const paginatedListings = useMemo(() => {
//     const start = (safePage - 1) * ITEMS_PER_PAGE;
//     return filteredListings.slice(start, start + ITEMS_PER_PAGE);
//   }, [filteredListings, safePage]);

//   // Selected listing object (for metadata strip & status messages)
//   const activeListing = useMemo(
//     () => listings.find((l) => l.id === selectedListingId) || null,
//     [listings, selectedListingId]
//   );

//   // Computed location label (like right-side blue hint in screenshot)
//   const locationSummary = useMemo(() => {
//     const px = listPhuongXa.find(
//       (p) => String(p.id) === String(selectedPhuongXaId)
//     )?.ten_xa;
//     const qh = listQuanHuyen.find(
//       (q) => String(q.id) === String(selectedQuanHuyenId)
//     )?.ten_quan;
//     const tt = listTinhThanh.find(
//       (t) => String(t.id) === String(selectedTinhThanhId)
//     )?.ten_tinh;
//     return [px, qh, tt].filter(Boolean).join(", ");
//   }, [
//     listPhuongXa,
//     listQuanHuyen,
//     listTinhThanh,
//     selectedPhuongXaId,
//     selectedQuanHuyenId,
//     selectedTinhThanhId,
//   ]);

//   // Form validation check
//   const isFormValid = useMemo(() => {
//     return (
//       tieuDe.trim().length > 0 &&
//       loaiPhong !== "" &&
//       giaThueMin !== "" &&
//       Number(giaThueMin) >= 0 &&
//       diaChiChiTiet.trim().length > 0 &&
//       selectedTinhThanhId !== "" &&
//       selectedQuanHuyenId !== "" &&
//       selectedPhuongXaId !== "" &&
//       tinhTrangNoiThat !== ""
//     );
//   }, [
//     tieuDe,
//     loaiPhong,
//     giaThueMin,
//     diaChiChiTiet,
//     selectedTinhThanhId,
//     selectedQuanHuyenId,
//     selectedPhuongXaId,
//     tinhTrangNoiThat,
//   ]);

//   // Combined images list for preview grid
//   const combinedImages = useMemo(() => {
//     const list = [];
//     if (anhDaiDien) {
//       list.push({ key: "cover", isCover: true, url_anh: anhDaiDien });
//     }
//     galleryImages.forEach((img, idx) => {
//       list.push({
//         key: img.id ? `img-${img.id}` : `pending-${idx}`,
//         id: img.id || null,
//         isCover: false,
//         url_anh: img.url_anh,
//       });
//     });
//     return list;
//   }, [anhDaiDien, galleryImages]);

//   // Location change handlers
//   const handleTinhThanhChange = async (e) => {
//     const val = e.target.value;
//     setSelectedTinhThanhId(val);
//     setSelectedQuanHuyenId("");
//     setSelectedPhuongXaId("");
//     setListPhuongXa([]);
//     await loadQuanHuyen(val);
//   };

//   const handleQuanHuyenChange = async (e) => {
//     const val = e.target.value;
//     setSelectedQuanHuyenId(val);
//     setSelectedPhuongXaId("");
//     await loadPhuongXa(val);
//   };

//   // Link NhaTro / PhongTro in Create Mode
//   const handleLinkNhaTroChange = async (e) => {
//     const houseId = e.target.value;
//     setLinkNhaTroId(houseId);
//     setLinkPhongTroId("");
//     setRoomsForLink([]);
//     if (!houseId) return;

//     const house = nhaTros.find((h) => String(h.id) === String(houseId));
//     if (house) {
//       setDiaChiChiTiet(house.dia_chi_chi_tiet || "");
//       const tId = house.tinh_thanh_id ? String(house.tinh_thanh_id) : "";
//       const qId = house.quan_huyen_id ? String(house.quan_huyen_id) : "";
//       const pId = house.phuong_xa_id ? String(house.phuong_xa_id) : "";
//       setSelectedTinhThanhId(tId);
//       if (tId) {
//         await loadQuanHuyen(tId);
//         setSelectedQuanHuyenId(qId);
//         if (qId) {
//           await loadPhuongXa(qId);
//           setSelectedPhuongXaId(pId);
//         }
//       }
//     }

//     try {
//       const res = await axios.get(`${API_BASE}/phong-tro`, {
//         params: { nha_tro_id: houseId },
//         headers: authHeaders,
//       });
//       if (res.data.status === 1) {
//         setRoomsForLink(res.data.data || []);
//       }
//     } catch (err) {
//       console.error("Lỗi lấy phòng trọ theo nhà trọ:", err);
//     }
//   };

//   const handleLinkPhongTroChange = (e) => {
//     const roomId = e.target.value;
//     setLinkPhongTroId(roomId);
//     const room = roomsForLink.find((r) => String(r.id) === String(roomId));
//     if (!room) return;
//     const house = nhaTros.find((h) => String(h.id) === String(linkNhaTroId));
//     if (!tieuDe.trim()) {
//       setTieuDe(
//         `Cho thuê phòng ${room.ten_phong}${house ? ` tại ${house.ten_nha_tro}` : ""}`
//       );
//     }
//     if (room.gia_thue) setGiaThueMin(String(Number(room.gia_thue)));
//     if (room.dien_tich) setDienTichMin(String(Number(room.dien_tich)));
//     if (room.tinh_trang_noi_that) setTinhTrangNoiThat(room.tinh_trang_noi_that);
//     if (room.ghi_chu && !moTa.trim()) setMoTa(room.ghi_chu);
//     if (room.anh_dai_dien && !anhDaiDien) setAnhDaiDien(room.anh_dai_dien);
//     if (Array.isArray(room.tien_ich_ids)) {
//       setSelectedTienIchIds(room.tien_ich_ids.map(Number));
//     }
//   };

//   // Toggle amenity chip
//   const handleToggleAmenity = (id) => {
//     const numId = Number(id);
//     setSelectedTienIchIds((prev) =>
//       prev.includes(numId)
//         ? prev.filter((item) => item !== numId)
//         : [...prev, numId]
//     );
//   };

//   // Add image URL
//   const handleAddImageUrl = async () => {
//     const trimmed = newImageUrl.trim();
//     if (!trimmed) return;
//     if (combinedImages.length >= MAX_IMAGES) {
//       setFeedback({
//         type: "error",
//         text: `Tối đa ${MAX_IMAGES} hình ảnh cho mỗi tin đăng.`,
//       });
//       return;
//     }

//     // If no cover image yet, assign anh_dai_dien first
//     if (!anhDaiDien) {
//       setAnhDaiDien(trimmed);
//       setNewImageUrl("");
//       setShowAddImageInput(false);
//       return;
//     }

//     if (editorMode === "edit" && selectedListingId) {
//       setImageSubmitting(true);
//       try {
//         const res = await axios.post(
//           `${API_BASE}/hinh-anh-tin-dang`,
//           { tin_dang_id: selectedListingId, url_anh: trimmed },
//           { headers: authHeaders }
//         );
//         if (res.data.status === 1 && res.data.data) {
//           setGalleryImages((prev) => [...prev, res.data.data]);
//           setNewImageUrl("");
//           setShowAddImageInput(false);
//         }
//       } catch (err) {
//         setFeedback({
//           type: "error",
//           text:
//             err.response?.data?.message ||
//             "Không thể thêm hình ảnh. Kiểm tra lại đường dẫn ảnh.",
//         });
//       } finally {
//         setImageSubmitting(false);
//       }
//     } else {
//       setGalleryImages((prev) => [...prev, { url_anh: trimmed }]);
//       setNewImageUrl("");
//       setShowAddImageInput(false);
//     }
//   };

//   // Remove image
//   const handleRemoveImage = async (imgItem, idxInGallery) => {
//     if (imgItem.isCover) {
//       setAnhDaiDien("");
//       return;
//     }
//     if (editorMode === "edit" && imgItem.id) {
//       try {
//         const res = await axios.delete(
//           `${API_BASE}/hinh-anh-tin-dang/${imgItem.id}`,
//           { headers: authHeaders }
//         );
//         if (res.data.status === 1) {
//           setGalleryImages((prev) => prev.filter((g) => g.id !== imgItem.id));
//         }
//       } catch (err) {
//         setFeedback({
//           type: "error",
//           text: err.response?.data?.message || "Không thể xóa hình ảnh.",
//         });
//       }
//     } else {
//       setGalleryImages((prev) =>
//         prev.filter((_, i) => i !== idxInGallery)
//       );
//     }
//   };

//   // Save (Update or Create)
//   const handleSubmitForm = async (e) => {
//     e.preventDefault();
//     setFeedback({ type: "", text: "" });

//     if (!isFormValid) {
//       setFeedback({
//         type: "error",
//         text: "Vui lòng điền đầy đủ các trường bắt buộc (*) trước khi lưu.",
//       });
//       return;
//     }

//     setSaving(true);
//     try {
//       if (editorMode === "edit" && selectedListingId) {
//         const payload = {
//           id: selectedListingId,
//           tieu_de: tieuDe.trim(),
//           mo_ta: moTa,
//           dia_chi_chi_tiet: diaChiChiTiet.trim(),
//           tinh_thanh_id: String(selectedTinhThanhId),
//           quan_huyen_id: String(selectedQuanHuyenId),
//           phuong_xa_id: String(selectedPhuongXaId),
//           gia_thue_min: Number(giaThueMin),
//           dien_tich_min: dienTichMin !== "" ? Number(dienTichMin) : null,
//           loai_phong: loaiPhong,
//           tinh_trang_noi_that: tinhTrangNoiThat,
//           anh_dai_dien: anhDaiDien || null,
//           tien_ich_ids: selectedTienIchIds,
//         };

//         const res = await axios.put(`${API_BASE}/tin-dang`, payload, {
//           headers: authHeaders,
//         });

//         if (res.data.status === 1) {
//           setFeedback({
//             type: "success",
//             text: "Cập nhật tin đăng thành công! Tin sẽ được kiểm duyệt lại nếu có thay đổi.",
//           });
//           await fetchListingsAndHouses(selectedListingId);
//         } else {
//           setFeedback({
//             type: "error",
//             text: res.data.message || "Cập nhật tin đăng thất bại.",
//           });
//         }
//       } else {
//         const payload = {
//           tieu_de: tieuDe.trim(),
//           mo_ta: moTa,
//           dia_chi_chi_tiet: diaChiChiTiet.trim(),
//           tinh_thanh_id: String(selectedTinhThanhId),
//           quan_huyen_id: String(selectedQuanHuyenId),
//           phuong_xa_id: String(selectedPhuongXaId),
//           gia_thue_min: Number(giaThueMin),
//           dien_tich_min: dienTichMin !== "" ? Number(dienTichMin) : null,
//           loai_phong: loaiPhong,
//           tinh_trang_noi_that: tinhTrangNoiThat,
//           anh_dai_dien: anhDaiDien || null,
//           vi_do: 16.0544,
//           kinh_do: 108.2022,
//           tien_ich_ids: selectedTienIchIds,
//           phong_tro_id: linkPhongTroId ? Number(linkPhongTroId) : null,
//         };

//         const res = await axios.post(`${API_BASE}/tin-dang`, payload, {
//           headers: authHeaders,
//         });

//         if (res.data.status === 1 && res.data.data) {
//           const newId = res.data.data.id;
//           // Persist additional gallery images if queued
//           if (galleryImages.length > 0) {
//             await Promise.all(
//               galleryImages.map((img) =>
//                 axios
//                   .post(
//                     `${API_BASE}/hinh-anh-tin-dang`,
//                     { tin_dang_id: newId, url_anh: img.url_anh },
//                     { headers: authHeaders }
//                   )
//                   .catch(() => null)
//               )
//             );
//           }

//           setFeedback({
//             type: "success",
//             text: "Đăng tin mới thành công! Tin đăng đang chờ Quản trị viên duyệt.",
//           });
//           setEditorMode("edit");
//           await fetchListingsAndHouses(newId);
//         } else {
//           setFeedback({
//             type: "error",
//             text: res.data.message || "Thêm tin đăng thất bại.",
//           });
//         }
//       }
//     } catch (err) {
//       console.error("Lỗi lưu tin đăng:", err);
//       const errMsg =
//         err.response?.data?.message ||
//         "Có lỗi xảy ra khi lưu tin đăng. Vui lòng kiểm tra lại dữ liệu.";
//       setFeedback({ type: "error", text: errMsg });
//     } finally {
//       setSaving(false);
//     }
//   };

//   // Cancel changes
//   const handleCancelForm = () => {
//     setFeedback({ type: "", text: "" });
//     if (editorMode === "edit" && activeListing) {
//       populateFormFromListing(activeListing);
//     } else if (listings.length > 0) {
//       populateFormFromListing(listings[0]);
//     } else {
//       switchToCreateMode();
//     }
//   };

//   // Trigger bottom delete confirmation banner
//   const requestDeleteListing = (item, e) => {
//     e.stopPropagation();
//     setDeleteTarget(item);
//     setTimeout(() => {
//       deleteBannerRef.current?.scrollIntoView({
//         behavior: "smooth",
//         block: "nearest",
//       });
//     }, 50);
//   };

//   // Confirm permanent delete
//   const handleConfirmDelete = async () => {
//     if (!deleteTarget) return;
//     setDeleting(true);
//     try {
//       const res = await axios.delete(
//         `${API_BASE}/tin-dang/${deleteTarget.id}`,
//         { headers: authHeaders }
//       );
//       if (res.data.status === 1) {
//         const deletedId = deleteTarget.id;
//         setDeleteTarget(null);
//         setFeedback({
//           type: "success",
//           text: `Đã xóa vĩnh viễn tin đăng ${formatListingCode(deletedId)}.`,
//         });
//         const remaining = listings.filter((l) => l.id !== deletedId);
//         setListings(remaining);
//         if (selectedListingId === deletedId) {
//           if (remaining.length > 0) {
//             await populateFormFromListing(remaining[0]);
//           } else {
//             switchToCreateMode();
//           }
//         }
//       } else {
//         setFeedback({
//           type: "error",
//           text: res.data.message || "Không thể xóa tin đăng.",
//         });
//       }
//     } catch (err) {
//       setFeedback({
//         type: "error",
//         text: err.response?.data?.message || "Đã xảy ra lỗi khi xóa tin đăng.",
//       });
//     } finally {
//       setDeleting(false);
//     }
//   };

//   return (
//     <div className="qltd-page">
//       <div className="qltd-container">
//         {/* TOP SUMMARY & ACTIONS BAR */}
//         <div className="qltd-topbar">
//           <div className="qltd-topbar-left">
//             <h1 className="qltd-title">Quản Lý Tin Đăng</h1>

//             <div className="qltd-house-pill" title="Lọc tin đăng theo nhà trọ">
//               <select
//                 className="qltd-house-select"
//                 value={selectedHouseId}
//                 onChange={(e) => {
//                   setSelectedHouseId(e.target.value);
//                   setCurrentPage(1);
//                 }}
//               >
//                 <option value="ALL">Tất cả nhà trọ</option>
//                 {nhaTros.map((house) => (
//                   <option key={house.id} value={String(house.id)}>
//                     {house.ten_nha_tro}
//                   </option>
//                 ))}
//               </select>
//               <i className="fa-solid fa-chevron-down qltd-house-caret"></i>
//             </div>

//             <span className="qltd-divider-v d-none d-md-inline-block"></span>

//             <div className="qltd-stats-inline">
//               <span className="qltd-stat-item">
//                 Tổng cộng <strong>{stats.total}</strong> tin đăng
//               </span>
//               <span className="qltd-stat-item qltd-stat-item--green">
//                 <span className="qltd-dot qltd-dot--green"></span>
//                 <strong>{stats.visible}</strong> Đang hiển thị
//               </span>
//               <span className="qltd-stat-item qltd-stat-item--amber">
//                 <span className="qltd-dot qltd-dot--amber"></span>
//                 <strong>{stats.pending}</strong> Chờ kiểm duyệt
//               </span>
//               <span className="qltd-stat-item qltd-stat-item--muted">
//                 <strong>{stats.hidden}</strong> Đã ẩn / Từ chối
//               </span>
//             </div>
//           </div>

//           <div className="qltd-topbar-actions">
//             <button
//               type="button"
//               className="qltd-btn-refresh"
//               onClick={() => fetchListingsAndHouses()}
//               disabled={loadingList}
//             >
//               <i
//                 className={`fa-solid fa-rotate-right ${loadingList ? "fa-spin" : ""}`}
//               ></i>
//               Làm mới danh sách
//             </button>

//             <button
//               type="button"
//               className="qltd-btn-add-primary"
//               onClick={switchToCreateMode}
//             >
//               <i className="fa-solid fa-plus"></i>+ Thêm Tin Đăng Mới
//             </button>
//           </div>
//         </div>

//         {/* MAIN 2-COLUMN WORKSPACE */}
//         <div className="qltd-workspace">
//           {/* LEFT PANEL: LISTINGS LIST */}
//           <div className="qltd-card qltd-list-panel">
//             {/* Status Filter Tabs */}
//             <div className="qltd-filter-tabs">
//               <button
//                 type="button"
//                 className={`qltd-filter-tab ${statusFilter === "ALL" ? "active" : ""}`}
//                 onClick={() => {
//                   setStatusFilter("ALL");
//                   setCurrentPage(1);
//                 }}
//               >
//                 Tất cả ({stats.total})
//               </button>
//               <button
//                 type="button"
//                 className={`qltd-filter-tab ${statusFilter === "HIEN_THI" ? "active" : ""}`}
//                 onClick={() => {
//                   setStatusFilter("HIEN_THI");
//                   setCurrentPage(1);
//                 }}
//               >
//                 Đang hiển thị ({stats.visible})
//               </button>
//               <button
//                 type="button"
//                 className={`qltd-filter-tab ${statusFilter === "CHO_XU_LY" ? "active" : ""}`}
//                 onClick={() => {
//                   setStatusFilter("CHO_XU_LY");
//                   setCurrentPage(1);
//                 }}
//               >
//                 Chờ duyệt ({stats.pending})
//               </button>
//               <button
//                 type="button"
//                 className={`qltd-filter-tab ${statusFilter === "AN" ? "active" : ""}`}
//                 onClick={() => {
//                   setStatusFilter("AN");
//                   setCurrentPage(1);
//                 }}
//               >
//                 Đã ẩn ({stats.hidden})
//               </button>
//             </div>

//             {/* Search Input */}
//             <div className="qltd-search-wrap">
//               <i className="fa-solid fa-magnifying-glass qltd-search-icon"></i>
//               <input
//                 type="text"
//                 className="qltd-search-input"
//                 placeholder="Tìm kiếm theo tiêu đề, loại phòng hoặc giá..."
//                 value={searchText}
//                 onChange={(e) => {
//                   setSearchText(e.target.value);
//                   setCurrentPage(1);
//                 }}
//               />
//               {searchText && (
//                 <button
//                   type="button"
//                   className="qltd-search-clear"
//                   onClick={() => {
//                     setSearchText("");
//                     setCurrentPage(1);
//                   }}
//                   aria-label="Xóa tìm kiếm"
//                 >
//                   <i className="fa-solid fa-xmark"></i>
//                 </button>
//               )}
//             </div>

//             {/* Listing Cards Stack */}
//             <div className="qltd-listing-stack">
//               {loadingList ? (
//                 <div className="text-center py-5">
//                   <div className="spinner-border text-primary" role="status">
//                     <span className="visually-hidden">Đang tải...</span>
//                   </div>
//                 </div>
//               ) : paginatedListings.length === 0 ? (
//                 <div className="text-center py-5 border rounded-3 bg-light">
//                   <i className="fa-regular fa-folder-open fs-2 text-secondary mb-2"></i>
//                   <p className="mb-1 fw-semibold text-secondary small">
//                     Không có tin đăng nào phù hợp.
//                   </p>
//                   <button
//                     type="button"
//                     className="btn btn-sm btn-outline-primary mt-2"
//                     onClick={switchToCreateMode}
//                   >
//                     + Đăng tin mới ngay
//                   </button>
//                 </div>
//               ) : (
//                 paginatedListings.map((item) => {
//                   const isSelected =
//                     editorMode === "edit" && selectedListingId === item.id;
//                   const statusInfo = getStatusInfo(item.trang_thai);

//                   return (
//                     <div
//                       key={item.id}
//                       className={`qltd-listing-item ${isSelected ? "selected" : ""}`}
//                       onClick={() => {
//                         setFeedback({ type: "", text: "" });
//                         populateFormFromListing(item);
//                       }}
//                     >
//                       <div className="qltd-item-main">
//                         <img
//                           src={resolveImageUrl(item.anh_dai_dien)}
//                           alt={item.tieu_de}
//                           className="qltd-item-thumb"
//                           onError={(e) => {
//                             e.currentTarget.src = FALLBACK_IMAGE;
//                           }}
//                         />

//                         <div className="qltd-item-body">
//                           <div className="qltd-item-top-meta">
//                             <span className="qltd-code-badge">
//                               {formatListingCode(item.id)}
//                             </span>
//                             <span className="qltd-item-metric">
//                               {item.trang_thai === "HIEN_THI" ? (
//                                 <>
//                                   <i className="fa-regular fa-eye"></i>
//                                   {item.luot_danh_gia ?? 0} đánh giá
//                                 </>
//                               ) : (
//                                 <>
//                                   <i className="fa-regular fa-clock"></i>
//                                   {formatRelativeTime(item.tao_luc)}
//                                 </>
//                               )}
//                             </span>
//                           </div>

//                           <h6 className="qltd-item-title" title={item.tieu_de}>
//                             {item.tieu_de}
//                           </h6>

//                           <div className="qltd-item-price-row">
//                             <span className="qltd-item-price">
//                               {Number(item.gia_thue_min || 0).toLocaleString(
//                                 "vi-VN"
//                               )}{" "}
//                               <span>đ/tháng</span>
//                             </span>
//                             <span className="qltd-item-area">
//                               {item.dien_tich_min
//                                 ? `${Number(item.dien_tich_min)} m²`
//                                 : "-- m²"}
//                             </span>
//                           </div>
//                         </div>
//                       </div>

//                       <div className="qltd-item-footer">
//                         <span
//                           className={`qltd-status-pill ${statusInfo.pillClass}`}
//                         >
//                           <i className={statusInfo.icon}></i>
//                           {statusInfo.label}
//                         </span>

//                         <div className="qltd-item-actions">
//                           <button
//                             type="button"
//                             className="qltd-mini-btn"
//                             title="Xem nhanh tin đăng"
//                             onClick={(e) => {
//                               e.stopPropagation();
//                               setPreviewListing(item);
//                             }}
//                           >
//                             <i className="fa-solid fa-arrow-up-right-from-square"></i>
//                           </button>

//                           <button
//                             type="button"
//                             className={`qltd-mini-btn ${
//                               isSelected ? "qltd-mini-btn--edit-active" : ""
//                             }`}
//                             onClick={(e) => {
//                               e.stopPropagation();
//                               setFeedback({ type: "", text: "" });
//                               populateFormFromListing(item);
//                             }}
//                           >
//                             <i className="fa-regular fa-pen-to-square"></i>
//                             {isSelected ? "Chỉnh sửa" : "Sửa"}
//                           </button>

//                           <button
//                             type="button"
//                             className="qltd-mini-btn qltd-mini-btn--delete"
//                             title="Xóa tin đăng"
//                             onClick={(e) => requestDeleteListing(item, e)}
//                           >
//                             <i className="fa-regular fa-trash-can"></i>
//                           </button>
//                         </div>
//                       </div>
//                     </div>
//                   );
//                 })
//               )}
//             </div>

//             {/* Pagination Footer */}
//             <div className="qltd-pagination">
//               <span>
//                 Hiện {paginatedListings.length} / {filteredListings.length} bài
//                 đăng
//               </span>

//               <div className="qltd-page-buttons">
//                 <button
//                   type="button"
//                   className="qltd-page-btn"
//                   disabled={safePage <= 1}
//                   onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
//                   aria-label="Trang trước"
//                 >
//                   <i className="fa-solid fa-chevron-left"></i>
//                 </button>
//                 {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
//                   (page) => (
//                     <button
//                       key={page}
//                       type="button"
//                       className={`qltd-page-btn ${safePage === page ? "active" : ""}`}
//                       onClick={() => setCurrentPage(page)}
//                     >
//                       {page}
//                     </button>
//                   )
//                 )}
//                 <button
//                   type="button"
//                   className="qltd-page-btn"
//                   disabled={safePage >= totalPages}
//                   onClick={() =>
//                     setCurrentPage((p) => Math.min(totalPages, p + 1))
//                   }
//                   aria-label="Trang sau"
//                 >
//                   <i className="fa-solid fa-chevron-right"></i>
//                 </button>
//               </div>
//             </div>
//           </div>

//           {/* RIGHT PANEL: EDIT / CREATE FORM */}
//           <form
//             className="qltd-card qltd-editor-panel"
//             onSubmit={handleSubmitForm}
//           >
//             {/* Editor Header */}
//             <div className="qltd-editor-header">
//               <div>
//                 <div className="qltd-editor-title-row">
//                   <h5>
//                     {editorMode === "edit"
//                       ? "Cập Nhật Thông Tin Tin Đăng"
//                       : "Thêm Tin Đăng Phòng Trọ Mới"}
//                   </h5>
//                   {editorMode === "edit" && selectedListingId && (
//                     <span className="qltd-code-badge">
//                       {formatListingCode(selectedListingId)}
//                     </span>
//                   )}
//                 </div>
//                 <p className="qltd-editor-subtitle">
//                   Liên kết trực tiếp qua màn hình quản lý bài đăng phòng trọ
//                 </p>
//               </div>

//               <div className="qltd-mode-switcher">
//                 <button
//                   type="button"
//                   className={`qltd-mode-btn ${editorMode === "edit" ? "active" : ""}`}
//                   disabled={listings.length === 0}
//                   onClick={() => {
//                     if (activeListing) {
//                       populateFormFromListing(activeListing);
//                     } else if (listings.length > 0) {
//                       populateFormFromListing(listings[0]);
//                     }
//                   }}
//                 >
//                   Chỉnh sửa tin đang chọn
//                 </button>
//                 <button
//                   type="button"
//                   className={`qltd-mode-btn ${editorMode === "create" ? "active" : ""}`}
//                   onClick={switchToCreateMode}
//                 >
//                   Thêm tin đăng mới
//                 </button>
//               </div>
//             </div>

//             {/* Feedback & Rejection Notice */}
//             {feedback.text && (
//               <div
//                 className={`alert py-2 px-3 mb-0 small fw-semibold ${
//                   feedback.type === "success"
//                     ? "alert-success"
//                     : "alert-danger"
//                 }`}
//               >
//                 <i
//                   className={`me-2 ${
//                     feedback.type === "success"
//                       ? "fa-solid fa-circle-check"
//                       : "fa-solid fa-circle-exclamation"
//                   }`}
//                 ></i>
//                 {feedback.text}
//               </div>
//             )}

//             {editorMode === "edit" &&
//               activeListing?.trang_thai === "TU_CHOI" &&
//               activeListing?.ly_do_tu_choi && (
//                 <div className="alert alert-warning py-2 px-3 mb-0 small">
//                   <strong>Lý do bị từ chối:</strong>{" "}
//                   {activeListing.ly_do_tu_choi}
//                 </div>
//               )}

//             {/* Optional quick link from NhaTro / PhongTro in Create Mode */}
//             {editorMode === "create" && nhaTros.length > 0 && (
//               <div className="qltd-room-link-box">
//                 <div className="qltd-form-group">
//                   <label className="qltd-label">
//                     <i className="fa-solid fa-link text-primary me-1"></i>
//                     Liên kết từ Nhà trọ (tùy chọn)
//                   </label>
//                   <select
//                     className="qltd-select"
//                     value={linkNhaTroId}
//                     onChange={handleLinkNhaTroChange}
//                   >
//                     <option value="">-- Chọn nhà trọ để điền nhanh --</option>
//                     {nhaTros.map((h) => (
//                       <option key={h.id} value={h.id}>
//                         {h.ten_nha_tro}
//                       </option>
//                     ))}
//                   </select>
//                 </div>

//                 <div className="qltd-form-group">
//                   <label className="qltd-label">Chọn Phòng trọ liên kết</label>
//                   <select
//                     className="qltd-select"
//                     value={linkPhongTroId}
//                     onChange={handleLinkPhongTroChange}
//                     disabled={!linkNhaTroId}
//                   >
//                     <option value="">-- Chọn phòng trọ --</option>
//                     {roomsForLink.map((p) => (
//                       <option key={p.id} value={p.id}>
//                         Phòng {p.ten_phong} (
//                         {Number(p.gia_thue || 0).toLocaleString("vi-VN")}đ)
//                       </option>
//                     ))}
//                   </select>
//                 </div>
//               </div>
//             )}

//             {/* 1. Tiêu đề bài đăng */}
//             <div className="qltd-form-group">
//               <div className="qltd-label-row">
//                 <label className="qltd-label" htmlFor="qltd-tieu-de">
//                   Tiêu đề bài đăng <span className="qltd-req">*</span>
//                 </label>
//                 <span
//                   className={
//                     tieuDe.trim().length >= 10
//                       ? "qltd-hint-valid"
//                       : "qltd-hint-warn"
//                   }
//                 >
//                   {tieuDe.trim().length >= 10
//                     ? "Độ chính xác hợp lệ"
//                     : "Nên nhập tiêu đề rõ ràng (>= 10 ký tự)"}
//                 </span>
//               </div>
//               <input
//                 id="qltd-tieu-de"
//                 type="text"
//                 className="qltd-input fw-semibold"
//                 placeholder="Ví dụ: Phòng trọ khép kín gác lửng ĐH Bách Khoa & Sư Phạm"
//                 value={tieuDe}
//                 onChange={(e) => setTieuDe(e.target.value)}
//                 required
//               />
//             </div>

//             {/* 2. Loại hình / Diện tích / Giá công khai / Tình trạng nội thất */}
//             <div className="qltd-grid-4">
//               <div className="qltd-form-group">
//                 <label className="qltd-label" htmlFor="qltd-loai-phong">
//                   Loại hình thuê <span className="qltd-req">*</span>
//                 </label>
//                 <select
//                   id="qltd-loai-phong"
//                   className="qltd-select"
//                   value={loaiPhong}
//                   onChange={(e) => setLoaiPhong(e.target.value)}
//                   required
//                 >
//                   {LOAI_PHONG_OPTIONS.map((opt) => (
//                     <option key={opt.value} value={opt.value}>
//                       {opt.label}
//                     </option>
//                   ))}
//                 </select>
//               </div>

//               <div className="qltd-form-group">
//                 <label className="qltd-label" htmlFor="qltd-dien-tich">
//                   Diện tích sử dụng <span className="qltd-req">*</span>
//                 </label>
//                 <div className="qltd-input-suffix-wrap">
//                   <input
//                     id="qltd-dien-tich"
//                     type="number"
//                     min="0"
//                     step="0.5"
//                     className="qltd-input"
//                     placeholder="25"
//                     value={dienTichMin}
//                     onChange={(e) => setDienTichMin(e.target.value)}
//                   />
//                   <span className="qltd-suffix">m²</span>
//                 </div>
//               </div>

//               <div className="qltd-form-group">
//                 <label className="qltd-label" htmlFor="qltd-gia-thue">
//                   Giá công khai <span className="qltd-req">*</span>
//                 </label>
//                 <div className="qltd-input-suffix-wrap">
//                   <input
//                     id="qltd-gia-thue"
//                     type="number"
//                     min="0"
//                     step="50000"
//                     className="qltd-input qltd-input--price"
//                     placeholder="2500000"
//                     value={giaThueMin}
//                     onChange={(e) => setGiaThueMin(e.target.value)}
//                     required
//                   />
//                   <span className="qltd-suffix">VND</span>
//                 </div>
//               </div>

//               <div className="qltd-form-group">
//                 <label className="qltd-label" htmlFor="qltd-noi-that">
//                   Tình trạng nội thất <span className="qltd-req">*</span>
//                 </label>
//                 <select
//                   id="qltd-noi-that"
//                   className="qltd-select"
//                   value={tinhTrangNoiThat}
//                   onChange={(e) => setTinhTrangNoiThat(e.target.value)}
//                   required
//                 >
//                   {NOI_THAT_OPTIONS.map((opt) => (
//                     <option key={opt.value} value={opt.value}>
//                       {opt.label}
//                     </option>
//                   ))}
//                 </select>
//               </div>
//             </div>

//             {/* 3. Địa chỉ chi tiết phòng trọ + Tỉnh / Quận / Phường */}
//             <div className="qltd-form-group">
//               <div className="qltd-label-row">
//                 <label className="qltd-label" htmlFor="qltd-dia-chi">
//                   Địa chỉ chi tiết phòng trọ <span className="qltd-req">*</span>
//                 </label>
//                 {locationSummary && (
//                   <span className="qltd-location-tag">
//                     <i className="fa-solid fa-location-arrow"></i>
//                     {locationSummary}
//                   </span>
//                 )}
//               </div>
//               <div className="qltd-input-prefix-wrap">
//                 <i className="fa-solid fa-location-dot qltd-prefix-icon"></i>
//                 <input
//                   id="qltd-dia-chi"
//                   type="text"
//                   className="qltd-input"
//                   placeholder="Số nhà, tên đường, khu vực (ví dụ: K382/14 Tôn Đức Thắng...)"
//                   value={diaChiChiTiet}
//                   onChange={(e) => setDiaChiChiTiet(e.target.value)}
//                   required
//                 />
//               </div>

//               <div className="qltd-grid-3 mt-1">
//                 <select
//                   className="qltd-select"
//                   value={selectedTinhThanhId}
//                   onChange={handleTinhThanhChange}
//                   required
//                   aria-label="Tỉnh/Thành phố"
//                 >
//                   <option value="">-- Tỉnh/Thành phố * --</option>
//                   {listTinhThanh.map((t) => (
//                     <option key={t.id} value={String(t.id)}>
//                       {t.ten_tinh}
//                     </option>
//                   ))}
//                 </select>

//                 <select
//                   className="qltd-select"
//                   value={selectedQuanHuyenId}
//                   onChange={handleQuanHuyenChange}
//                   disabled={!selectedTinhThanhId}
//                   required
//                   aria-label="Quận/Huyện"
//                 >
//                   <option value="">-- Quận/Huyện * --</option>
//                   {listQuanHuyen.map((q) => (
//                     <option key={q.id} value={String(q.id)}>
//                       {q.ten_quan}
//                     </option>
//                   ))}
//                 </select>

//                 <select
//                   className="qltd-select"
//                   value={selectedPhuongXaId}
//                   onChange={(e) => setSelectedPhuongXaId(e.target.value)}
//                   disabled={!selectedQuanHuyenId}
//                   required
//                   aria-label="Phường/Xã"
//                 >
//                   <option value="">-- Phường/Xã * --</option>
//                   {listPhuongXa.map((p) => (
//                     <option key={p.id} value={String(p.id)}>
//                       {p.ten_xa}
//                     </option>
//                   ))}
//                 </select>
//               </div>

//               {/* Meta info strip matching reference */}
//               <div className="qltd-meta-strip">
//                 <span>
//                   <i className="fa-solid fa-tag text-warning"></i>
//                   Giá hiển thị:{" "}
//                   <strong>
//                     {giaThueMin
//                       ? `${Number(giaThueMin).toLocaleString("vi-VN")}đ/tháng`
//                       : "Chưa nhập"}
//                   </strong>
//                 </span>
//                 <span>
//                   <i className="fa-solid fa-phone text-primary"></i>
//                   Liên hệ:{" "}
//                   <strong>
//                     {activeListing?.so_dien_thoai_lien_he ||
//                       JSON.parse(localStorage.getItem("user") || "{}")
//                         .so_dien_thoai ||
//                       "Theo tài khoản"}
//                   </strong>
//                 </span>
//                 <span>
//                   <i className="fa-solid fa-star text-success"></i>
//                   Đánh giá:{" "}
//                   <strong className="text-success">
//                     {activeListing
//                       ? `${activeListing.diem_danh_gia ?? 0}/5 (${activeListing.luot_danh_gia ?? 0} lượt)`
//                       : "Tin mới"}
//                   </strong>
//                 </span>
//               </div>
//             </div>

//             {/* 4. Tiện ích sẵn có trong phòng */}
//             <div className="qltd-form-group">
//               <label className="qltd-label">Tiện ích sẵn có trong phòng</label>
//               <div className="qltd-amenities-grid">
//                 {listTienIch.length > 0 ? (
//                   listTienIch.map((item) => {
//                     const isChecked = selectedTienIchIds.includes(
//                       Number(item.id)
//                     );
//                     return (
//                       <div
//                         key={item.id}
//                         role="checkbox"
//                         aria-checked={isChecked}
//                         tabIndex={0}
//                         className={`qltd-amenity-chip ${isChecked ? "checked" : ""}`}
//                         onClick={() => handleToggleAmenity(item.id)}
//                         onKeyDown={(e) => {
//                           if (e.key === " " || e.key === "Enter") {
//                             e.preventDefault();
//                             handleToggleAmenity(item.id);
//                           }
//                         }}
//                       >
//                         <span className="qltd-check-box">
//                           {isChecked && <i className="fa-solid fa-check"></i>}
//                         </span>
//                         <span>{item.ten_tien_ich}</span>
//                       </div>
//                     );
//                   })
//                 ) : (
//                   <span className="text-muted small">
//                     Đang tải danh sách tiện ích...
//                   </span>
//                 )}
//               </div>
//             </div>

//             {/* 5. Hình ảnh thực tế & Mô tả phòng */}
//             <div className="qltd-grid-2">
//               <div className="qltd-form-group">
//                 <div className="qltd-label-row">
//                   <label className="qltd-label">
//                     Hình ảnh thực tế ({combinedImages.length}/{MAX_IMAGES} ảnh){" "}
//                     <span className="qltd-req">*</span>
//                   </label>
//                   <span className="text-muted" style={{ fontSize: "11.5px" }}>
//                     JPG/PNG/URL
//                   </span>
//                 </div>

//                 <div className="qltd-images-grid">
//                   {combinedImages.map((imgItem, idx) => {
//                     const galleryIdx = anhDaiDien ? idx - 1 : idx;
//                     return (
//                       <div key={imgItem.key} className="qltd-image-tile">
//                         <img
//                           src={resolveImageUrl(imgItem.url_anh)}
//                           alt={`Ảnh phòng ${idx + 1}`}
//                           onError={(e) => {
//                             e.currentTarget.src = FALLBACK_IMAGE;
//                           }}
//                         />
//                         {imgItem.isCover && (
//                           <span className="qltd-image-cover-badge">Ảnh bìa</span>
//                         )}
//                         <button
//                           type="button"
//                           className="qltd-image-remove"
//                           title="Xóa ảnh này"
//                           onClick={() =>
//                             handleRemoveImage(imgItem, galleryIdx)
//                           }
//                         >
//                           <i className="fa-solid fa-xmark"></i>
//                         </button>
//                       </div>
//                     );
//                   })}

//                   {combinedImages.length < MAX_IMAGES && (
//                     <button
//                       type="button"
//                       className="qltd-image-add-btn"
//                       onClick={() => setShowAddImageInput((prev) => !prev)}
//                     >
//                       <i className="fa-regular fa-image fs-6"></i>
//                       <span>+ Thêm</span>
//                     </button>
//                   )}
//                 </div>

//                 {showAddImageInput && (
//                   <div className="qltd-add-img-inline">
//                     <input
//                       type="url"
//                       className="qltd-input"
//                       placeholder="Dán URL hình ảnh (https://...)"
//                       value={newImageUrl}
//                       onChange={(e) => setNewImageUrl(e.target.value)}
//                     />
//                     <button
//                       type="button"
//                       className="btn btn-sm btn-primary text-nowrap"
//                       disabled={imageSubmitting || !newImageUrl.trim()}
//                       onClick={handleAddImageUrl}
//                     >
//                       {imageSubmitting ? "Đang thêm..." : "Thêm ảnh"}
//                     </button>
//                   </div>
//                 )}
//               </div>

//               <div className="qltd-form-group">
//                 <label className="qltd-label" htmlFor="qltd-mo-ta">
//                   Mô tả phòng & nội quy dãy trọ
//                 </label>
//                 <textarea
//                   id="qltd-mo-ta"
//                   className="qltd-textarea"
//                   rows={5}
//                   placeholder="- Mô tả vị trí, khoảng cách trường học&#10;- Tiện nghi phòng, giờ giấc, an ninh..."
//                   value={moTa}
//                   onChange={(e) => setMoTa(e.target.value)}
//                 />
//               </div>
//             </div>

//             {/* Editor Footer */}
//             <div className="qltd-editor-footer">
//               <div className="qltd-validation-status">
//                 <i
//                   className={`fa-solid ${
//                     isFormValid
//                       ? "fa-circle-check text-primary"
//                       : "fa-circle-exclamation text-warning"
//                   }`}
//                 ></i>
//                 <span>
//                   {isFormValid
//                     ? "Trường bắt buộc & giá niêm yết đúng quy chuẩn."
//                     : "Vui lòng hoàn thành đầy đủ các trường bắt buộc (*)."}
//                 </span>
//                 <span
//                   className={`qltd-valid-badge ${
//                     isFormValid ? "" : "qltd-valid-badge--warn"
//                   }`}
//                 >
//                   {isFormValid ? "Hợp lệ 100%" : "Chưa đủ thông tin"}
//                 </span>
//               </div>

//               <div className="qltd-footer-buttons">
//                 <button
//                   type="button"
//                   className="qltd-btn-cancel"
//                   onClick={handleCancelForm}
//                 >
//                   Hủy thao tác
//                 </button>
//                 <button
//                   type="submit"
//                   className="qltd-btn-save"
//                   disabled={saving}
//                 >
//                   <i className="fa-solid fa-floppy-disk"></i>
//                   {saving
//                     ? "Đang xử lý..."
//                     : editorMode === "edit"
//                       ? "Lưu & Cập Nhật Tin"
//                       : "Đăng Tin Mới"}
//                 </button>
//               </div>
//             </div>
//           </form>
//         </div>

//         {/* BOTTOM DELETE CONFIRMATION BANNER */}
//         {deleteTarget && (
//           <div ref={deleteBannerRef} className="qltd-delete-banner">
//             <div className="qltd-delete-banner-text">
//               <i className="fa-solid fa-triangle-exclamation text-danger fs-5"></i>
//               <span>
//                 <strong>Xác nhận xóa:</strong> Bạn có chắc chắn muốn xóa vĩnh
//                 viễn tin đăng{" "}
//                 <strong>{formatListingCode(deleteTarget.id)}</strong> (
//                 {deleteTarget.tieu_de})?
//               </span>
//             </div>

//             <div className="qltd-delete-banner-actions">
//               <button
//                 type="button"
//                 className="qltd-btn-delete-abort"
//                 onClick={() => setDeleteTarget(null)}
//                 disabled={deleting}
//               >
//                 Hủy bỏ
//               </button>
//               <button
//                 type="button"
//                 className="qltd-btn-delete-confirm"
//                 onClick={handleConfirmDelete}
//                 disabled={deleting}
//               >
//                 <i className="fa-solid fa-trash-can"></i>
//                 {deleting ? "Đang xóa..." : "Xác nhận Xóa Vĩnh Viễn"}
//               </button>
//             </div>
//           </div>
//         )}
//       </div>

//       {/* QUICK PREVIEW MODAL */}
//       {previewListing && (
//         <div
//           className="qltd-modal-overlay"
//           onClick={() => setPreviewListing(null)}
//         >
//           <div
//             className="qltd-modal-box p-4"
//             onClick={(e) => e.stopPropagation()}
//           >
//             <div className="d-flex justify-content-between align-items-start mb-3">
//               <div>
//                 <span className="qltd-code-badge me-2">
//                   {formatListingCode(previewListing.id)}
//                 </span>
//                 <span
//                   className={`qltd-status-pill ${getStatusInfo(previewListing.trang_thai).pillClass}`}
//                 >
//                   <i
//                     className={getStatusInfo(previewListing.trang_thai).icon}
//                   ></i>
//                   {getStatusInfo(previewListing.trang_thai).label}
//                 </span>
//                 <h5 className="fw-bold mt-2 mb-0">{previewListing.tieu_de}</h5>
//               </div>
//               <button
//                 type="button"
//                 className="btn-close"
//                 onClick={() => setPreviewListing(null)}
//                 aria-label="Đóng"
//               ></button>
//             </div>

//             <img
//               src={resolveImageUrl(previewListing.anh_dai_dien)}
//               alt={previewListing.tieu_de}
//               className="w-100 rounded-3 mb-3"
//               style={{ maxHeight: "260px", objectFit: "cover" }}
//               onError={(e) => {
//                 e.currentTarget.src = FALLBACK_IMAGE;
//               }}
//             />

//             <div className="row g-2 mb-3 small">
//               <div className="col-sm-6">
//                 <strong>Giá thuê:</strong>{" "}
//                 <span className="text-primary fw-bold">
//                   {Number(previewListing.gia_thue_min || 0).toLocaleString(
//                     "vi-VN"
//                   )}{" "}
//                   đ/tháng
//                 </span>
//               </div>
//               <div className="col-sm-6">
//                 <strong>Diện tích:</strong>{" "}
//                 {previewListing.dien_tich_min
//                   ? `${Number(previewListing.dien_tich_min)} m²`
//                   : "Chưa cập nhật"}
//               </div>
//               <div className="col-12">
//                 <strong>Địa chỉ:</strong> {previewListing.dia_chi_chi_tiet}
//                 {previewListing.phuong_xa?.ten_xa
//                   ? `, ${previewListing.phuong_xa.ten_xa}`
//                   : ""}
//                 {previewListing.quan_huyen?.ten_quan
//                   ? `, ${previewListing.quan_huyen.ten_quan}`
//                   : ""}
//                 {previewListing.tinh_thanh?.ten_tinh
//                   ? `, ${previewListing.tinh_thanh.ten_tinh}`
//                   : ""}
//               </div>
//             </div>

//             {previewListing.mo_ta && (
//               <div className="p-3 bg-light rounded-3 small mb-3">
//                 <strong>Mô tả chi tiết:</strong>
//                 <p className="mb-0 mt-1" style={{ whiteSpace: "pre-line" }}>
//                   {previewListing.mo_ta}
//                 </p>
//               </div>
//             )}

//             <div className="d-flex justify-content-end gap-2">
//               <button
//                 type="button"
//                 className="btn btn-sm btn-outline-secondary"
//                 onClick={() => setPreviewListing(null)}
//               >
//                 Đóng
//               </button>
//               <button
//                 type="button"
//                 className="btn btn-sm btn-primary"
//                 onClick={() => {
//                   const target = previewListing;
//                   setPreviewListing(null);
//                   populateFormFromListing(target);
//                 }}
//               >
//                 <i className="fa-regular fa-pen-to-square me-1"></i>
//                 Chỉnh sửa tin này
//               </button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }
