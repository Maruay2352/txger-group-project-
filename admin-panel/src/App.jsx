// admin-panel/src/App.jsx
import React, { useState, useEffect } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://txger-backend.onrender.com';

function App() {
  const [currentTab, setCurrentTab] = useState('bookings'); 
  const [adminBookings, setAdminBookings] = useState([]);
  const [allRooms, setAllRooms] = useState([]);
  const [refundList, setRefundList] = useState([]); 
  const [activeSlipView, setActiveSlipView] = useState(null);

  const [activeRefundId, setActiveRefundId] = useState('');
  const [refundSlipFile, setRefundSlipFile] = useState(null);
  const [isRefundUploading, setIsRefundUploading] = useState(false);

  const [roomFormData, setRoomFormData] = useState({ name: '', type: '', price: '' });
  const [roomImageFiles, setRoomImageFiles] = useState([]); 
  const [isProcessingRoom, setIsProcessingRoom] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState(null);

  const fetchAdminData = async () => {
    try {
      const resBookings = await fetch(`${API_BASE_URL}/api/bookings`);
      if (resBookings.ok) setAdminBookings(await resBookings.json());
      const resRooms = await fetch(`${API_BASE_URL}/api/rooms`);
      if (resRooms.ok) setAllRooms(await resRooms.json());
      const resRefunds = await fetch(`${API_BASE_URL}/api/refunds`);
      if (resRefunds.ok) setRefundList(await resRefunds.json());
    } catch (error) { console.error(error); }
  };

  useEffect(() => {
    fetchAdminData();
    const interval = setInterval(fetchAdminData, 3000); 
    return () => clearInterval(interval);
  }, []);

  // 🔴 ปุ่มลบแบบรายคน - หน้าใบจอง
  const clearSingleBooking = async (id) => {
    if (!window.confirm('ยืนยันลบประวัติคนจองคนนี้ออกจากฐานข้อมูลแบบถาวร?')) return;
    const res = await fetch(`${API_BASE_URL}/api/bookings/${id}`, { method: 'DELETE' });
    if (res.ok) { alert('ลบรายชื่อเสร็จสิ้น'); fetchAdminData(); }
  };

  // 🔥 ปุ่มล้างบางทั้งหมด - หน้าใบจอง
  const clearAllBookings = async () => {
    if (!window.confirm('คุณต้องการเคลียร์ข้อมูลคนจองทั้งหมดทิ้งทั้งหน้ากระดานใช่ไหม?')) return;
    const res = await fetch(`${API_BASE_URL}/api/bookings`, { method: 'DELETE' });
    if (res.ok) { alert('ล้างประวัติเกลี้ยงบอร์ดเรียบร้อยครับ'); fetchAdminData(); }
  };

  // 🔴 ปุ่มลบแบบรายคน - หน้าเงินคืน
  const clearSingleRefund = async (id) => {
    if (!window.confirm('ยืนยันลบประวัติคิวเงินคืนคนนี้ออกจากระบบ?')) return;
    const res = await fetch(`${API_BASE_URL}/api/refunds/${id}`, { method: 'DELETE' });
    if (res.ok) { alert('ลบรายชื่อเสร็จสิ้น'); fetchAdminData(); }
  };

  // 🔥 ปุ่มล้างบางทั้งหมด - หน้าเงินคืน
  const clearAllRefunds = async () => {
    if (!window.confirm('คุณต้องการเคลียร์รายการคิวเงินคืนทั้งหมดทิ้งทั้งหน้ากระดานใช่ไหม?')) return;
    const res = await fetch(`${API_BASE_URL}/api/refunds`, { method: 'DELETE' });
    if (res.ok) { alert('ล้างประวัติเกลี้ยงบอร์ดเรียบร้อยครับ'); fetchAdminData(); }
  };

  const startEditRoom = (room) => {
    setEditingRoomId(room._id);
    setRoomFormData({ name: room.name || '', type: room.type || '', price: room.price || '' });
    setCurrentTab('manage');
  };

  const cancelEditMode = () => {
    setEditingRoomId(null);
    setRoomFormData({ name: '', type: '', price: '' });
    setRoomImageFiles([]);
  };

  const handleRoomFormSubmit = async (e) => {
    e.preventDefault();
    setIsProcessingRoom(true);
    const formDataToSend = new FormData();
    formDataToSend.append('name', roomFormData.name);
    formDataToSend.append('type', roomFormData.type);
    formDataToSend.append('price', roomFormData.price);
    for (let i = 0; i < roomImageFiles.length; i++) { formDataToSend.append('images', roomImageFiles[i]); }
    try {
      let url = `${API_BASE_URL}/api/rooms`; 
      let method = 'POST';
      if (editingRoomId) { 
        url = `${API_BASE_URL}/api/rooms/${editingRoomId}`; 
        method = 'PUT'; 
      }
      const response = await fetch(url, { method: method, body: formDataToSend });
      if (response.ok) { alert('✨ ดำเนินการเกี่ยวกับยูนิตสำเร็จ!'); cancelEditMode(); fetchAdminData(); setCurrentTab('rooms'); }
    } catch (error) { alert('เชื่อมต่อล้มเหลว'); } finally { setIsProcessingRoom(false); }
  };

  const handleUploadRefundSlipSubmit = async (e) => {
    e.preventDefault();
    if (!refundSlipFile) return alert('กรุณาเลือกไฟล์ภาพสลิปที่โอนคืนก่อนครับ');
    setIsRefundUploading(true);
    const refundFormData = new FormData();
    refundFormData.append('slip', refundSlipFile);
    try {
      const response = await fetch(`${API_BASE_URL}/api/refunds/${activeRefundId}/approve`, {
        method: 'PATCH',
        body: refundFormData
      });
      if (response.ok) {
        alert('คืนเงินมัดจำและบันทึกหลักฐานสลิปเรียบร้อยแล้ว');
        setActiveRefundId(''); setRefundSlipFile(null); fetchAdminData();
      } else { alert('เกิดข้อผิดพลาดในการส่งหลักฐานเงินคืน'); }
    } catch (error) { alert('ระบบเกิดข้อผิดพลาด'); } finally { setIsRefundUploading(false); }
  };

  const handleAdminAction = async (bookingId, actionStatus) => {
    let confirmMsg = "ยืนยันการจัดการคำขอนี้";
    if (actionStatus === 'approved') confirmMsg = "อนุมัติสิทธิ์ พร้อมส่งอีเมลหาลูกค้า";
    if (actionStatus === 'rejected') confirmMsg = "ปฏิเสธสิทธิ์ใบจองนี้ใช่ไหม?";
    if (actionStatus === 'cancelled') confirmMsg = "ยกเลิกสิทธิ์ย้อนหลัง?";
    if (!window.confirm(confirmMsg)) return;
    try {
      const response = await fetch(`${API_BASE_URL}/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: actionStatus })
      });
      if (response.ok) { alert('บันทึกคำสั่งดำเนินการเสร็จสิ้น!'); fetchAdminData(); }
    } catch (error) { alert('ระบบผิดพลาด'); }
  };

  const getRoomName = (roomObj) => {
    if (!roomObj) return 'ไม่ระบุห้อง';
    return typeof roomObj === 'object' ? roomObj.name : roomObj;
  };

  return (
    <div style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', backgroundColor: '#f4f3ef', minHeight: '100vh', letterSpacing: '0.02em', display: 'flex', flexDirection: 'column' }}>
      <style>{`
        .admin-table th, .admin-table td { padding: 16px 20px; text-align: left; border-bottom: 1px solid #e1dfd8; font-size: 0.85rem; }
        .admin-table th { background-color: #eae7dc; color: #605c54; font-weight: 500; font-size: 0.75rem; letter-spacing: 1px; }
        .admin-table tr:hover { background-color: #fafaf8; }
        .input-luxury { width: 100%; padding: 12px; border: 1px solid #cbd5e1; outline: none; background-color: #f8fafc; }
        .tab-btn { background: none; border: none; padding: 15px 25px; font-size: 0.85rem; cursor: pointer; color: #a19c91; border-bottom: 2px solid transparent; }
        .tab-btn.active { color: #1a1a1a; border-bottom: 2px solid #9a8c75; font-weight: 500; }
        .fade-in-view { animation: viewFadeIn 0.5s ease both; }
        @keyframes viewFadeIn { 0% { opacity: 0; transform: translateY(10px); } 100% { opacity: 1; transform: translateY(0); } }
      `}</style>

      <header style={{ textAlign: 'center', maxWidth: '1000px', margin: '40px auto 20px auto' }}>
        <h1 style={{ color: '#1a1a1a', margin: 0, fontSize: '2rem', letterSpacing: '6px', fontWeight: '300' }}>🐯 TXGER GROUP BOARDROOM</h1>
      </header>

      <nav style={{ display: 'flex', justifyContent: 'center', backgroundColor: '#ffffff', borderTop: '1px solid #e1dfd8', borderBottom: '1px solid #e1dfd8', marginBottom: '40px' }}>
        <button className={`tab-btn ${currentTab === 'bookings' ? 'active' : ''}`} onClick={() => setCurrentTab('bookings')}>📥 ใบจองหลัก ({adminBookings.length})</button>
        <button className={`tab-btn ${currentTab === 'rooms' ? 'active' : ''}`} onClick={() => setCurrentTab('rooms')}>🚪 ยูนิตอาคารทั้งหมด ({allRooms.length})</button>
        <button className={`tab-btn ${currentTab === 'manage' ? 'active' : ''}`} onClick={() => setCurrentTab('manage')}>{editingRoomId ? '📝 โหมดแก้ไขยูนิต' : '➕ เพิ่มยูนิตที่พัก'}</button>
        <button className={`tab-btn ${currentTab === 'refunds' ? 'active' : ''}`} style={{ color: currentTab === 'refunds' ? '#e03131' : '#a19c91' }} onClick={() => setCurrentTab('refunds')}>💸 คลีนนิ่งระบบคืนเงิน ({refundList.filter(r=>r.status!=='approved').length})</button>
      </nav>

      <div style={{ maxWidth: '1200px', width: '100%', margin: '0 auto', padding: '0 20px', boxSizing: 'border-box' }}>
        
        {/* แท็บ 1: ใบจองหลัก */}
        {currentTab === 'bookings' && (
          <div className="fade-in-view" style={{ backgroundColor: '#ffffff', border: '1px solid #e1dfd8', padding: '30px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, fontWeight: '400' }}>📥 รายการผู้ขอเข้าพักหอพักล่าสุด</h3>
              {adminBookings.length > 0 && <button onClick={clearAllBookings} style={{ backgroundColor: '#fff5f5', color: '#e03131', border: '1px solid #ffe3e3', padding: '10px 20px', fontSize: '0.8rem', fontWeight: 'bold', cursor: 'pointer' }}>🔥 เคลียร์ใบจองทั้งหมด</button>}
            </div>
            <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr><th>ห้องพัก</th><th>ผู้ขอจอง</th><th>ข้อมูลติดต่อ</th><th>ช่วงเวลาสัญญา</th><th>หลักฐานชำระเงิน</th><th>สถานะธุรกรรมและการออกสิทธิ์</th><th>ลบรายคน</th></tr>
              </thead>
              <tbody>
                {adminBookings.map(b => (
                  <tr key={b._id}>
                    <td style={{ fontWeight: '600' }}>{getRoomName(b.roomId)}</td>
                    <td>{b.customerName}</td>
                    <td>📞 {b.phone}<br/>✉️ {b.email}</td>
                    <td>เข้า: {b.checkIn}<br/>ออก: {b.checkOut}</td>
                    <td>{b.slipUrl ? <button onClick={() => setActiveSlipView(b.slipUrl)} style={{ backgroundColor: '#1a1a1a', color: '#fff', border: 'none', padding: '6px 12px', cursor: 'pointer', fontSize: '0.75rem' }}>👁️ ส่องสลิป</button> : <span style={{ color: '#cbd5e1', fontSize: '0.85rem' }}>รอเงินเข้า</span>}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '0.75rem', padding: '4px 8px', fontWeight: '500', backgroundColor: b.status === 'pending' ? '#fff9db' : b.status === 'approved' ? '#e6f4ea' : '#ffe3e3', color: b.status === 'pending' ? '#f59f00' : b.status === 'approved' ? '#137333' : '#c92a2a' }}>{b.status}</span>
                        {b.status === 'pending' && (
                          <>
                            <button style={{ backgroundColor: '#2b8a3e', color: 'white', border: 'none', padding: '4px 10px', cursor: 'pointer', fontSize: '0.75rem' }} onClick={() => handleAdminAction(b._id, 'approved')}>อนุมัติ</button>
                            <button style={{ backgroundColor: '#e03131', color: 'white', border: 'none', padding: '4px 10px', cursor: 'pointer', fontSize: '0.75rem' }} onClick={() => handleAdminAction(b._id, 'rejected')}>ไม่อนุมัติ</button>
                          </>
                        )}
                        {b.status === 'approved' && <button style={{ backgroundColor: '#495057', color: 'white', border: 'none', padding: '4px 10px', cursor: 'pointer', fontSize: '0.75rem' }} onClick={() => handleAdminAction(b._id, 'cancelled')}>🔄 ยกเลิกสิทธิ์</button>}
                      </div>
                    </td>
                    <td><button onClick={() => clearSingleBooking(b._id)} style={{ background: 'none', border: 'none', color: '#e03131', fontSize: '1.1rem', cursor: 'pointer' }}>🗑️</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* แท็บ 2: คลังห้อง */}
        {currentTab === 'rooms' && (
          <div className="fade-in-view" style={{ backgroundColor: '#ffffff', border: '1px solid #e1dfd8', padding: '30px' }}>
            <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr><th>รูปหน้าปก</th><th>หมายเลขยูนิต</th><th>ประเภทโครงการ</th><th>อัตราค่าเช่า</th><th>สถานะห้อง</th><th>การจัดการ</th></tr></thead>
              <tbody>
                {allRooms.map(r => (
                  <tr key={r._id}>
                    <td><img src={r.images && r.images[0] ? r.images[0] : 'https://placehold.co/60x40'} style={{ width: '60px', height: '40px', objectFit: 'cover' }} alt="Thumb" /></td>
                    <td style={{ fontWeight: '600' }}>{r.name}</td><td style={{ color: '#9a8c75' }}>{r.type}</td><td>{r.price ? r.price.toLocaleString() : 0} บาท</td>
                    <td><span style={{ fontSize: '0.75rem', padding: '3px 8px', backgroundColor: r.status === 'available' ? '#e6f4ea' : '#ffe3e3', color: r.status === 'available' ? '#137333' : '#c92a2a' }}>{r.status}</span></td>
                    <td><button onClick={() => startEditRoom(r)} style={{ backgroundColor: '#1a1a1a', color: 'white', border: 'none', padding: '6px 12px', cursor: 'pointer', fontSize: '0.75rem' }}>📝 แก้ไขข้อมูล</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* แท็บ 3: เพิ่มห้อง */}
        {currentTab === 'manage' && (
          <div className="fade-in-view" style={{ backgroundColor: '#ffffff', border: '1px solid #e1dfd8', padding: '40px', maxWidth: '800px', margin: '0 auto' }}>
            <h3 style={{ margin: '0 0 25px 0', fontWeight: '400' }}>{editingRoomId ? '📝 โหมดแก้ไขข้อมูลห้อง' : '➕ เพิ่มยูนิตโครงการใหม่'}</h3>
            <form onSubmit={handleRoomFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div><label style={{ fontSize: '0.75rem' }}>ชื่อ/หมายเลขห้องพัก</label><input type="text" className="input-luxury" required value={roomFormData.name} onChange={(e) => setRoomFormData({...roomFormData, name: e.target.value})} /></div>
                <div><label style={{ fontSize: '0.75rem' }}>ราคาค่าเช่า</label><input type="number" className="input-luxury" required value={roomFormData.price} onChange={(e) => setRoomFormData({...roomFormData, price: e.target.value})} /></div>
              </div>
              <div><label style={{ fontSize: '0.75rem' }}>ประเภทห้อง</label><input type="text" className="input-luxury" required value={roomFormData.type} onChange={(e) => setRoomFormData({...roomFormData, type: e.target.value})} /></div>
              <div><label style={{ fontSize: '0.75rem' }}>รูปภาพประกอบ</label><input type="file" accept="image/*" multiple required={!editingRoomId} onChange={(e) => setRoomImageFiles(e.target.files)} /></div>
              <button type="submit" disabled={isProcessingRoom} style={{ backgroundColor: '#1a1a1a', color: 'white', padding: '14px 40px', border: 'none', cursor: 'pointer' }}>
                {isProcessingRoom ? 'กำลังบันทึก...' : 'บันทึกข้อมูลโครงการ'}
              </button>
            </form>
          </div>
        )}

        {/* แท็บ 4: คลีนนิ่งระบบคืนเงิน */}
        {currentTab === 'refunds' && (
          <div style={{ display: 'flex', gap: '30px', alignItems: 'flex-start' }}>
            <div style={{ backgroundColor: '#ffffff', border: '1px solid #e1dfd8', padding: '30px', flex: 1, overflowX: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ margin: 0, fontWeight: '400' }}>💸 ทะเบียนคิวเงินคืนมัดจำ</h3>
                {refundList.length > 0 && <button onClick={clearAllRefunds} style={{ backgroundColor: '#fff5f5', color: '#e03131', border: '1px solid #ffe3e3', padding: '10px 20px', fontSize: '0.8rem', fontWeight: 'bold', cursor: 'pointer' }}>เคลียร์รายการเงินคืนทั้งหมด</button>}
              </div>
              <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr><th>ยูนิตห้อง</th><th>ผู้รับเงินคืน</th><th>ข้อมูลธุรกรรมที่ลูกค้าลงทะเบียนมา</th><th>จำนวนเงิน</th><th>สถานะคิวโอน</th><th>หลักฐานธุรกรรม</th><th>ลบรายคน</th></tr>
                </thead>
                <tbody>
                  {refundList.map(r => (
                    <tr key={r._id}>
                      <td style={{ fontWeight: '600', color: '#e03131' }}>{r.bookingId ? getRoomName(r.bookingId.roomId) : '-'}</td>
                      <td>{r.accountName || '-'}</td>
                      <td>
                        <div style={{ lineHeight: '1.6', fontSize: '0.8rem' }}>
                          ชื่อบัญชี: <strong>คุณ {r.accountName}</strong><br/>
                          ธนาคาร: <strong>{r.bankName}</strong><br/>
                          เลขบัญชี: <strong>{r.accountNumber}</strong>
                        </div>
                      </td>
                      <td style={{ fontWeight: '600' }}>{r.amount ? r.amount.toLocaleString() : 0} THB</td>
                      <td>
                        <span style={{ fontSize: '0.75rem', padding: '4px 8px', fontWeight: '500', backgroundColor: r.status === 'pending' ? '#fff5f5' : '#e6f4ea', color: r.status === 'pending' ? '#e03131' : '#137333' }}>
                          {r.status === 'pending' && '⚠️ รอโอนเงินคืน'}
                          {r.status === 'approved' && '✓ คืนเงินสำเร็จ'}
                        </span>
                      </td>
                      <td>
                        {r.status === 'pending' && <button onClick={() => setActiveRefundId(r._id)} style={{ backgroundColor: '#e03131', color: 'white', border: 'none', padding: '6px 12px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 'bold' }}>📸 แนบสลิป & ปิดบิล</button>}
                        {r.status === 'approved' && r.slipUrl && <button onClick={() => setActiveSlipView(r.slipUrl)} style={{ backgroundColor: '#2b8a3e', color: '#fff', border: 'none', padding: '4px 8px', cursor: 'pointer', fontSize: '0.75rem' }}>👁️ ส่องสลิปคืนเงิน</button>}
                      </td>
                      <td><button onClick={() => clearSingleRefund(r._id)} style={{ background: 'none', border: 'none', color: '#e03131', fontSize: '1.1rem', cursor: 'pointer' }}>🗑️</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {activeRefundId && (
              <div className="fade-in-view" style={{ backgroundColor: '#ffffff', border: '1px solid #e03131', padding: '25px', width: '320px', boxSizing: 'border-box' }}>
                <h4 style={{ margin: '0 0 10px 0', color: '#e03131' }}>📸 แนบหลักฐานสลิปเงินคืน</h4>
                <form onSubmit={handleUploadRefundSlipSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  <div><input type="file" accept="image/*" required onChange={(e) => setRefundSlipFile(e.target.files[0])} /></div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button type="button" onClick={() => { setActiveRefundId(''); setRefundSlipFile(null); }} style={{ width: '35%', padding: '10px', background: '#f1f3f5', border: 'none' }}>ปิด</button>
                    <button type="submit" disabled={isRefundUploading} style={{ width: '65%', padding: '10px', background: '#e03131', color: 'white', border: 'none', fontWeight: 'bold' }}>{isRefundUploading ? 'กำลังส่งข้อมูล...' : '✓ โอนเงินคืนสำเร็จ'}</button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}
      </div>

      {activeSlipView && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(26, 26, 26, 0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000 }} onClick={() => setActiveSlipView(null)}>
          <div style={{ backgroundColor: '#ffffff', padding: '20px', maxWidth: '420px', width: '100%' }} onClick={(e) => e.stopPropagation()}><img src={activeSlipView} alt="Slip" style={{ width: '100%', maxHeight: '520px', objectFit: 'contain' }} /></div>
        </div>
      )}
    </div>
  );
}

export default App;
