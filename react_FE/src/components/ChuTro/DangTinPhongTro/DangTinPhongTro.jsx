import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function DangTinPhongTro() {
  const [searchParams] = useSearchParams();
  const urlPhongTroId = searchParams.get('phong_tro_id');
  const navigate = useNavigate();

  // 1. Form state variables
  const [tieuDe, setTieuDe] = useState('');
  const [moTa, setMoTa] = useState('');
  const [diaChiChiTiet, setDiaChiChiTiet] = useState('');
  const [selectedTinhThanhId, setSelectedTinhThanhId] = useState('');
  const [selectedQuanHuyenId, setSelectedQuanHuyenId] = useState('');
  const [selectedPhuongXaId, setSelectedPhuongXaId] = useState('');
  const [giaThueMin, setGiaThueMin] = useState('');
  const [dienTichMin, setDienTichMin] = useState('');
  const [tinhTrangNoiThat, setTinhTrangNoiThat] = useState('TRONG');
  const [anhDaiDien, setAnhDaiDien] = useState('');
  const [tenLienHe, setTenLienHe] = useState('');
  const [soDienThoaiLienHe, setSoDienThoaiLienHe] = useState('');

  // House and Room link states
  const [listNhaTro, setListNhaTro] = useState([]);
  const [loadingNhaTro, setLoadingNhaTro] = useState(true);
  const [nhaTroLoadError, setNhaTroLoadError] = useState('');
  const [selectedNhaTroId, setSelectedNhaTroId] = useState('');
  const [listPhongTro, setListPhongTro] = useState([]);
  const [loadingPhongTro, setLoadingPhongTro] = useState(false);
  const [phongTroLoadError, setPhongTroLoadError] = useState('');
  const [phongTroId, setPhongTroId] = useState(urlPhongTroId || '');

  // 2. Options loaded from Backend
  const [listTinhThanh, setListTinhThanh] = useState([]);
  const [listQuanHuyen, setListQuanHuyen] = useState([]);
  const [listPhuongXa, setListPhuongXa] = useState([]);
  const [listTienIch, setListTienIch] = useState([]);
  const [selectedTienIchIds, setSelectedTienIchIds] = useState([]);

  // 3. Status messages
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Options lists
  const noiThats = [
    { value: 'TRONG', label: 'Trống' },
    { value: 'CO_BAN', label: 'Cơ bản' },
    { value: 'DAY_DU', label: 'Đầy đủ' },
    { value: 'CAO_CAP', label: 'Cao cấp' }
  ];

  // Load provinces and utilities on mount
  useEffect(() => {
    axios.get('http://127.0.0.1:8000/api/tinh-thanh')
      .then(res => {
        if (res.data.status === 1) {
          setListTinhThanh(res.data.data);
        }
      })
      .catch(err => console.error("Lỗi lấy Tỉnh/Thành:", err));

    axios.get('http://127.0.0.1:8000/api/tien-ich')
      .then(res => {
        if (res.data.status === 1) {
          setListTienIch(res.data.data);
        }
      })
      .catch(err => console.error("Lỗi lấy danh sách Tiện ích:", err));

    // Auto-populate landlord profile details
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    if (userStr) {
      const u = JSON.parse(userStr);
      if (u.ho_ten) setTenLienHe(u.ho_ten);
      if (u.so_dien_thoai) setSoDienThoaiLienHe(u.so_dien_thoai);
    }

    if (token) {
      axios.get('http://127.0.0.1:8000/api/nha-tro', {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => {
        if (res.data.status !== 1 || !Array.isArray(res.data.data)) {
          throw new Error(res.data.message || 'Không thể tải danh sách nhà trọ.');
        }
        setListNhaTro(res.data.data);
      })
      .catch(err => {
        setNhaTroLoadError(err.response?.data?.message || err.message || "Lỗi lấy danh sách nhà trọ.");
      })
      .finally(() => setLoadingNhaTro(false));
    } else {
      setNhaTroLoadError('Vui lòng đăng nhập bằng tài khoản chủ trọ để đăng tin.');
      setLoadingNhaTro(false);
    }
  }, []);

  const prefillLocationFromHouse = (house) => {
    if (!house) return;
    setDiaChiChiTiet(house.dia_chi_chi_tiet || '');
    setSelectedTinhThanhId(house.tinh_thanh_id || '');
    if (house.tinh_thanh_id) {
      axios.get('http://127.0.0.1:8000/api/quan-huyen', {
        params: { tinh_thanh_id: house.tinh_thanh_id }
      })
      .then(qhRes => {
        if (qhRes.data.status === 1) {
          setListQuanHuyen(qhRes.data.data);
          setSelectedQuanHuyenId(house.quan_huyen_id || '');
          if (house.quan_huyen_id) {
            return axios.get('http://127.0.0.1:8000/api/phuong-xa', {
              params: { quan_huyen_id: house.quan_huyen_id }
            });
          }
        }
      })
      .then(pxRes => {
        if (pxRes && pxRes.data.status === 1) {
          setListPhuongXa(pxRes.data.data);
          setSelectedPhuongXaId(house.phuong_xa_id || '');
        }
      })
      .catch(err => console.error("Lỗi lấy danh mục địa lý khi prefill:", err));
    }
  };

  const loadRoomsForHouse = (houseId) => {
    const token = localStorage.getItem('token');
    if (!token || !houseId) {
      setLoadingPhongTro(false);
      return;
    }

    setLoadingPhongTro(true);
    setPhongTroLoadError('');
    axios.get('http://127.0.0.1:8000/api/phong-tro', {
      params: { nha_tro_id: houseId },
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      if (res.data.status !== 1 || !Array.isArray(res.data.data)) {
        throw new Error(res.data.message || 'Không thể tải danh sách phòng trọ.');
      }
      setListPhongTro(res.data.data);
    })
    .catch(err => {
      setPhongTroLoadError(err.response?.data?.message || err.message || "Lỗi lấy danh sách phòng trọ.");
    })
    .finally(() => setLoadingPhongTro(false));
  };

  const fetchRoomAndPrefill = (roomId) => {
    const token = localStorage.getItem('token');
    if (!token || !roomId) return;

    axios.get(`http://127.0.0.1:8000/api/phong-tro/${roomId}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      if (res.data.status === 1) {
        const room = res.data.data;
        if (room.tin_dang_id) {
          setError('Phòng trọ đã được đăng tin trước đó rồi, không thể đăng thêm tin mới.');
          setPhongTroId('');
          return;
        }
        setError('');
        setPhongTroId(room.id);
        setGiaThueMin(room.gia_thue ?? '');
        setDienTichMin(room.dien_tich ?? '');
        setTinhTrangNoiThat(room.tinh_trang_noi_that || 'TRONG');
        setMoTa(room.ghi_chu || '');
        setAnhDaiDien(room.anh_dai_dien || '');
        setSelectedTienIchIds(
          room.tien_ich_ids && Array.isArray(room.tien_ich_ids)
            ? room.tien_ich_ids.map(Number)
            : []
        );

        if (room.nha_tro) {
          const house = room.nha_tro;
          setSelectedNhaTroId(house.id);
          setTieuDe(`Cho thuê phòng ${room.ten_phong} tại ${house.ten_nha_tro}`);

          loadRoomsForHouse(house.id);

          prefillLocationFromHouse(house);
        }
      }
    })
    .catch(err => console.error("Lỗi lấy chi tiết phòng trọ:", err));
  };

  // Prefill form values if phong_tro_id is provided in URL query parameters
  useEffect(() => {
    if (urlPhongTroId) {
      fetchRoomAndPrefill(urlPhongTroId);
    }
  }, [urlPhongTroId]);

  // Handle TinhThanh change
  const handleTinhThanhChange = (e) => {
    const val = e.target.value;
    setSelectedTinhThanhId(val);
    setSelectedQuanHuyenId('');
    setSelectedPhuongXaId('');
    setListQuanHuyen([]);
    setListPhuongXa([]);

    if (val) {
      axios.get('http://127.0.0.1:8000/api/quan-huyen', {
        params: { tinh_thanh_id: val }
      })
      .then(res => {
        if (res.data.status === 1) {
          setListQuanHuyen(res.data.data);
        }
      })
      .catch(err => console.error(err));
    }
  };

  // Handle QuanHuyen change
  const handleQuanHuyenChange = (e) => {
    const val = e.target.value;
    setSelectedQuanHuyenId(val);
    setSelectedPhuongXaId('');
    setListPhuongXa([]);

    if (val) {
      axios.get('http://127.0.0.1:8000/api/phuong-xa', {
        params: { quan_huyen_id: val }
      })
      .then(res => {
        if (res.data.status === 1) {
          setListPhuongXa(res.data.data);
        }
      })
      .catch(err => console.error(err));
    }
  };

  // Handle NhaTro change to load associated rooms
  const handleNhaTroChange = (e) => {
    const val = e.target.value;
    setSelectedNhaTroId(val);
    setPhongTroId('');
    setListPhongTro([]);
    setPhongTroLoadError('');
    setTieuDe('');
    setGiaThueMin('');
    setDienTichMin('');
    setAnhDaiDien('');
    setSelectedTienIchIds([]);

    if (val) {
      const selectedHouse = listNhaTro.find(n => String(n.id) === String(val));
      if (selectedHouse) {
        prefillLocationFromHouse(selectedHouse);
      }
      loadRoomsForHouse(val);
    } else {
      setLoadingPhongTro(false);
      setDiaChiChiTiet('');
      setSelectedTinhThanhId('');
      setSelectedQuanHuyenId('');
      setSelectedPhuongXaId('');
      setListQuanHuyen([]);
      setListPhuongXa([]);
    }
  };

  const handlePhongTroChange = (e) => {
    const val = e.target.value;
    if (val) {
      const selectedRoom = listPhongTro.find(p => String(p.id) === String(val));
      if (selectedRoom && selectedRoom.tin_dang_id) {
        setError('Phòng trọ đã được đăng tin trước đó rồi');
        alert('Phòng trọ đã được đăng tin trước đó rồi');
        setPhongTroId('');
        return;
      }
      setError('');
      setPhongTroId(val);
      fetchRoomAndPrefill(val);
    } else {
      setPhongTroId('');
      setTieuDe('');
      setGiaThueMin('');
      setDienTichMin('');
      setAnhDaiDien('');
      setSelectedTienIchIds([]);
    }
  };

  // Handle utility selection checkbox
  const handleTienIchCheckboxChange = (id) => {
    if (selectedTienIchIds.includes(id)) {
      setSelectedTienIchIds(selectedTienIchIds.filter(item => item !== id));
    } else {
      setSelectedTienIchIds([...selectedTienIchIds, id]);
    }
  };

  // Handle Form Submission
  const handleSubmit = (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (listNhaTro.length === 0) {
      setError('Vui lòng thêm nhà trọ và phòng trọ trong Quản lý phòng trọ trước khi đăng tin.');
      return;
    }

    if (!selectedNhaTroId || !phongTroId) {
      setError('Vui lòng chọn Nhà trọ và Phòng trọ trước khi đăng tin.');
      return;
    }

    // Retrieve Auth token
    const token = localStorage.getItem('token') || '';

    const payload = {
      tieu_de: tieuDe,
      mo_ta: moTa,
      dia_chi_chi_tiet: diaChiChiTiet,
      tinh_thanh_id: selectedTinhThanhId,
      quan_huyen_id: selectedQuanHuyenId,
      phuong_xa_id: selectedPhuongXaId,
      gia_thue_min: Number(giaThueMin),
      dien_tich_min: dienTichMin ? Number(dienTichMin) : null,
      loai_phong: 'PHONG_TRO',
      tinh_trang_noi_that: tinhTrangNoiThat,
      anh_dai_dien: anhDaiDien || null,
      vi_do: 16.0544, // Tọa độ mẫu ngẫu nhiên
      kinh_do: 108.2022,
      ten_lien_he: tenLienHe || null,
      so_dien_thoai_lien_he: soDienThoaiLienHe || null,
      tien_ich_ids: selectedTienIchIds,
      phong_tro_id: phongTroId ? Number(phongTroId) : null
    };

    axios.post('http://127.0.0.1:8000/api/tin-dang', payload, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
    .then(res => {
      if (res.data.status === 1) {
        alert('Đăng tin thành công! Vui lòng chờ Ban quản trị duyệt bài.');
        navigate('/chu-tro/quan-ly-tin-dang');
      } else {
        setError(res.data.message || 'Đăng tin thất bại.');
      }
    })
    .catch(err => {
      console.error("Lỗi đăng tin:", err);
      if (err.response && err.response.status === 401) {
        setError('Phiên làm việc hết hạn hoặc bạn chưa đăng nhập. Vui lòng đăng nhập lại.');
      } else if (err.response && err.response.data) {
        setError(err.response.data.message || 'Đăng tin thất bại. Vui lòng kiểm tra lại dữ liệu.');
      } else {
        setError('Có lỗi xảy ra khi kết nối máy chủ.');
      }
    });
  };

  const canShowListingForm = !loadingNhaTro && !nhaTroLoadError && listNhaTro.length > 0;
  const hasUnlistedRoom = listPhongTro.some(room => !room.tin_dang_id);

  return (
    <div className="container mt-5 mb-5">
      <div className="card shadow">
        <div className="card-header bg-danger py-3">
          <h5 className="mb-0 text-white fw-bold">
            <i className="fa-solid fa-square-plus me-2"></i> ĐĂNG TIN PHÒNG TRỌ MỚI
          </h5>
        </div>

        <div className="card-body p-4">
          {message && <div className="alert alert-success">{message}</div>}
          {error && <div className="alert alert-danger">{error}</div>}

          {loadingNhaTro && (
            <div className="alert alert-info">Đang kiểm tra danh sách nhà trọ của bạn...</div>
          )}

          {nhaTroLoadError && (
            <div className="alert alert-danger">{nhaTroLoadError}</div>
          )}

          {!loadingNhaTro && !nhaTroLoadError && listNhaTro.length === 0 && (
            <div className="alert alert-warning">
              <p className="mb-2">
                Bạn chưa có nhà trọ để đăng tin. Hãy thêm nhà trọ và ít nhất một phòng trong Quản lý phòng trọ trước.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate('/chu-tro/quan-ly-phong-tro')}
              >
                Đi đến Quản lý phòng trọ
              </button>
            </div>
          )}

          {canShowListingForm && (
          <form onSubmit={handleSubmit}>
            <div className="row">
              {/* CỘT TRÁI: THÔNG TIN CHI TIẾT PHÒNG */}
              <div className="col-md-8">
                {/* 1. Tiêu đề */}
                <div className="mb-3">
                  <label className="form-label fw-bold text-start w-100">
                    <h6><b>Tiêu đề bài đăng <span className="text-danger">*</span></b></h6>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ví dụ: Căn hộ Studio cao cấp gần Đại học Duy Tân, full nội thất..."
                    value={tieuDe}
                    onChange={(e) => setTieuDe(e.target.value)}
                    required
                  />
                </div>

                {/* 2. Ảnh phòng trọ & Giá thuê */}
                <div className="row">
                  <div className="col-md-8 mb-3">
                    <label className="form-label fw-bold text-start w-100">
                      <h6><b>URL hình ảnh phòng trọ</b></h6>
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Tự động lấy từ phòng trọ đã chọn"
                      value={anhDaiDien}
                      disabled
                      style={{ backgroundColor: "#f8f9fa" }}
                    />
                  </div>

                  <div className="col-md-4 mb-3">
                    <label className="form-label fw-bold text-start w-100">
                      <h6><b>Giá thuê (/tháng) VNĐ <span className="text-danger">*</span></b></h6>
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      placeholder="Ví dụ: 3000000"
                      value={giaThueMin}
                      onChange={(e) => setGiaThueMin(e.target.value)}
                      required
                      min="0"
                    />
                  </div>
                </div>

                {/* 3. Người liên hệ & SĐT */}
                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-bold text-start w-100">
                      <h6><b>Người liên hệ</b></h6>
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Họ và tên người liên hệ"
                      value={tenLienHe}
                      disabled
                      style={{ backgroundColor: "#f8f9fa" }}
                    />
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label fw-bold text-start w-100">
                      <h6><b>Số điện thoại liên hệ</b></h6>
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Nhập số điện thoại liên hệ"
                      value={soDienThoaiLienHe}
                      disabled
                      style={{ backgroundColor: "#f8f9fa" }}
                    />
                  </div>
                </div>

                {/* 4. Tình trạng nội thất */}
                <div className="row">
                  <div className="col-md-12 mb-3">
                    <label className="form-label fw-bold text-start w-100">
                      <h6><b>Tình trạng nội thất <span className="text-danger">*</span></b></h6>
                    </label>
                    <select 
                      className="form-select" 
                      value={tinhTrangNoiThat} 
                      onChange={(e) => setTinhTrangNoiThat(e.target.value)}
                      required
                    >
                      {noiThats.map(nt => (
                        <option key={nt.value} value={nt.value}>{nt.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 5. Mô tả chi tiết */}
                <div className="mb-3">
                  <label className="form-label fw-bold text-start w-100">
                    <h6><b>Mô tả chi tiết phòng trọ</b></h6>
                  </label>
                  <textarea
                    className="form-control"
                    rows="4"
                    placeholder="Mô tả các chi tiết, giờ giấc ra vào, chi phí điện nước, dịch vụ kèm theo..."
                    value={moTa}
                    onChange={(e) => setMoTa(e.target.value)}
                  ></textarea>
                </div>
              </div>

              {/* CỘT PHẢI: ĐỊA CHỈ & DIỆN TÍCH & TIỆN ÍCH */}
              <div className="col-md-4">
                {/* Nhà trọ & Phòng trọ liên kết */}
                <div className="mb-4 border rounded p-3 bg-light text-start">
                  <h6 className="fw-bold mb-3 text-primary"><i className="fa-solid fa-link me-1"></i>Liên kết phòng trọ của bạn</h6>
                  
                  <div className="mb-3">
                    <label className="form-label small fw-bold">Chọn Nhà trọ <span className="text-danger">*</span></label>
                    <select 
                      className="form-select form-select-sm" 
                      value={selectedNhaTroId} 
                      onChange={handleNhaTroChange}
                      required
                    >
                      <option value="">-- Chọn Nhà trọ --</option>
                      {listNhaTro.map(n => (
                        <option key={n.id} value={n.id}>{n.ten_nha_tro}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="form-label small fw-bold">Chọn Phòng trọ <span className="text-danger">*</span></label>
                    <select 
                      className="form-select form-select-sm" 
                      value={phongTroId} 
                      onChange={handlePhongTroChange}
                      disabled={!selectedNhaTroId}
                      required
                    >
                      <option value="">-- Chọn Phòng trọ --</option>
                      {listPhongTro.map(p => (
                        <option key={p.id} value={p.id} disabled={Boolean(p.tin_dang_id)}>
                          {p.ten_phong} ({Number(p.gia_thue).toLocaleString('vi-VN')}đ){p.tin_dang_id ? ' - Đã đăng tin' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  {loadingPhongTro && (
                    <div className="alert alert-info mt-2 mb-0 py-2">Đang tải phòng trọ...</div>
                  )}

                  {phongTroLoadError && (
                    <div className="alert alert-danger mt-2 mb-0 py-2">{phongTroLoadError}</div>
                  )}

                  {selectedNhaTroId && !loadingPhongTro && !phongTroLoadError && !hasUnlistedRoom && (
                    <div className="alert alert-warning mt-3 mb-0">
                      <p className="small mb-2">
                        Nhà trọ này chưa có phòng trống để đăng tin. Hãy thêm phòng mới hoặc chọn nhà trọ khác.
                      </p>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => navigate('/chu-tro/quan-ly-phong-tro')}
                      >
                        Quản lý nhà trọ và phòng
                      </button>
                    </div>
                  )}
                </div>

                {/* 6. Thành phố */}
                <div className="mb-3">
                  <label className="form-label fw-bold text-start w-100">
                    <h6><b>Thành phố <span className="text-danger">*</span></b></h6>
                  </label>
                  <select 
                    className="form-select" 
                    value={selectedTinhThanhId} 
                    onChange={handleTinhThanhChange}
                    disabled
                    style={{ backgroundColor: "#f8f9fa" }}
                    required
                  >
                    <option value="">Chọn Thành phố</option>
                    {listTinhThanh.map(t => (
                      <option key={t.id} value={t.id}>{t.ten_tinh}</option>
                    ))}
                  </select>
                </div>

                {/* 7. Quận/Huyện */}
                <div className="mb-3">
                  <label className="form-label fw-bold text-start w-100">
                    <h6><b>Quận/Huyện <span className="text-danger">*</span></b></h6>
                  </label>
                  <select 
                    className="form-select" 
                    value={selectedQuanHuyenId} 
                    onChange={handleQuanHuyenChange}
                    disabled
                    style={{ backgroundColor: "#f8f9fa" }}
                    required
                  >
                    <option value="">Chọn Quận/Huyện</option>
                    {listQuanHuyen.map(q => (
                      <option key={q.id} value={q.id}>{q.ten_quan}</option>
                    ))}
                  </select>
                </div>

                {/* 8. Phường/Xã */}
                <div className="mb-3">
                  <label className="form-label fw-bold text-start w-100">
                    <h6><b>Phường/Xã <span className="text-danger">*</span></b></h6>
                  </label>
                  <select 
                    className="form-select" 
                    value={selectedPhuongXaId} 
                    onChange={(e) => setSelectedPhuongXaId(e.target.value)}
                    disabled
                    style={{ backgroundColor: "#f8f9fa" }}
                    required
                  >
                    <option value="">Chọn Phường/Xã</option>
                    {listPhuongXa.map(p => (
                      <option key={p.id} value={p.id}>{p.ten_xa}</option>
                    ))}
                  </select>
                </div>

                {/* 9. Địa điểm chi tiết */}
                <div className="mb-3">
                  <label className="form-label fw-bold text-start w-100">
                    <h6><b>Địa chỉ cụ thể <span className="text-danger">*</span></b></h6>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Tự động lấy từ nhà trọ đã chọn"
                    value={diaChiChiTiet}
                    disabled
                    style={{ backgroundColor: "#f8f9fa" }}
                    required
                  />
                </div>

                {/* 10. Diện tích */}
                <div className="mb-3">
                  <label className="form-label fw-bold text-start w-100">
                    <h6><b>Diện tích (m²)</b></h6>
                  </label>
                  <input
                    type="number"
                    className="form-control"
                    placeholder="Diện tích sử dụng"
                    value={dienTichMin}
                    onChange={(e) => setDienTichMin(e.target.value)}
                    min="0"
                  />
                </div>

                {/* 11. Danh sách tiện ích (Tải động từ DB) */}
                <div className="mb-3 text-start">
                  <label className="form-label fw-bold w-100">
                    <h6><b>Tiện ích trọ kèm theo</b></h6>
                  </label>
                  <div className="border rounded p-3 bg-light" style={{ maxHeight: '160px', overflowY: 'auto' }}>
                    {listTienIch.length > 0 ? (
                      listTienIch.map(item => (
                        <div className="form-check mb-2" key={item.id}>
                          <input
                            type="checkbox"
                            className="form-check-input"
                            id={`utility-${item.id}`}
                            checked={selectedTienIchIds.includes(item.id)}
                            onChange={() => handleTienIchCheckboxChange(item.id)}
                          />
                          <label className="form-check-label small" htmlFor={`utility-${item.id}`}>
                            {item.bieu_tuong && <i className={`${item.bieu_tuong} me-1 text-muted`}></i>}
                            {item.ten_tien_ich}
                          </label>
                        </div>
                      ))
                    ) : (
                      <span className="text-muted small">Không tìm thấy tiện ích nào</span>
                    )}
                  </div>
                </div>

                {/* Submit button */}
                <button type="submit" className="btn btn-danger w-100 mt-3 py-2 fw-bold shadow-sm">
                  XÁC NHẬN ĐĂNG TIN
                </button>
              </div>
            </div>
          </form>
          )}
        </div>
      </div>
    </div>
  );
}