-- Du lieu nen toi thieu de he thong dung duoc ngay sau khi tao schema.
-- Sinh tu DB dev. CHI gom bang tham chieu (Roles, QuestionCategories, Departments),
-- KHONG chua tai khoan nguoi dung nao - tai khoan Admin do ung dung tu tao khi khoi dong.
-- Idempotent: chay lai nhieu lan khong nhan ban du lieu.
SET NOCOUNT ON;
SET QUOTED_IDENTIFIER ON;
GO

-- Roles: Id phai GIU NGUYEN (code hardcode RoleId 1=Admin, 3=Student, 5=DeptManager, 6=ThiSinhNgoai)
SET IDENTITY_INSERT [Roles] ON;
IF NOT EXISTS (SELECT 1 FROM [Roles] WHERE Id = 1) INSERT INTO [Roles] (Id, RoleCode, RoleName, Description) VALUES (1, N'Admin', N'Quản trị hệ thống', N'Quản trị viên');
IF NOT EXISTS (SELECT 1 FROM [Roles] WHERE Id = 2) INSERT INTO [Roles] (Id, RoleCode, RoleName, Description) VALUES (2, N'LanhDao', N'Lãnh đạo', N'Lãnh đạo');
IF NOT EXISTS (SELECT 1 FROM [Roles] WHERE Id = 3) INSERT INTO [Roles] (Id, RoleCode, RoleName, Description) VALUES (3, N'User', N'Người dùng', N'Người dùng');
IF NOT EXISTS (SELECT 1 FROM [Roles] WHERE Id = 4) INSERT INTO [Roles] (Id, RoleCode, RoleName, Description) VALUES (4, N'ChuyenVien', N'Chuyên viên', N'Chuyên viên');
IF NOT EXISTS (SELECT 1 FROM [Roles] WHERE Id = 5) INSERT INTO [Roles] (Id, RoleCode, RoleName, Description) VALUES (5, N'DeptManager', N'Quản lý Khoa', N'Quản lý Khoa');
IF NOT EXISTS (SELECT 1 FROM [Roles] WHERE Id = 6) INSERT INTO [Roles] (Id, RoleCode, RoleName, Description) VALUES (6, N'ThiSinhNgoai', N'Thí sinh ngoài', N'Thí sinh ngoài bệnh viện');
SET IDENTITY_INSERT [Roles] OFF;
GO

-- QuestionCategories: BAT BUOC phai co, man hinh tao/import cau hoi can questionCategoryId.
-- Ten category duoc EssayQuestionHelper dung de phan biet tu luan (TL) vs trac nghiem (TN).
SET IDENTITY_INSERT [QuestionCategories] ON;
IF NOT EXISTS (SELECT 1 FROM [QuestionCategories] WHERE Id = 1) INSERT INTO [QuestionCategories] (Id, CategoryName, Description) VALUES (1, N'TN', N'Trắc Nghiệm');
IF NOT EXISTS (SELECT 1 FROM [QuestionCategories] WHERE Id = 2) INSERT INTO [QuestionCategories] (Id, CategoryName, Description) VALUES (2, N'TL', N'');
SET IDENTITY_INSERT [QuestionCategories] OFF;
GO

-- Departments: trang dang ky cong khai (/dang-ky) va form tao nguoi dung deu can danh sach nay.
-- Khong ghim Id (khong co gi hardcode theo Id khoa), doi chieu theo DepartmentName.
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'BAN GIÁM ĐỐC') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'BAN_GIAM_DOC', N'BAN GIÁM ĐỐC', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Phòng Tổ chức cán bộ') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'PHONG_TO_CHUC_CAN_BO', N'Phòng Tổ chức cán bộ', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Phòng Tài chính kế toán') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'PHONG_TAI_CHINH_KE_TOAN', N'Phòng Tài chính kế toán', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Phòng Điều dưỡng') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'PHONG_DIEU_DUONG', N'Phòng Điều dưỡng', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Phòng Kế hoạch tổng hợp') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'PHONG_KE_HOACH_TONG_HOP', N'Phòng Kế hoạch tổng hợp', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Phòng Chỉ đạo tuyến') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'PHONG_CHI_DAO_TUYEN', N'Phòng Chỉ đạo tuyến', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Phòng Công nghệ thông tin') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'PHONG_CONG_NGHE_THONG_TIN', N'Phòng Công nghệ thông tin', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Phòng Vật tư, trang thiết bị y tế') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'PHONG_VAT_TU_TRANG_THIET_BI_Y_TE', N'Phòng Vật tư, trang thiết bị y tế', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Phòng Quản lý chất lượng') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'PHONG_QUAN_LY_CHAT_LUONG', N'Phòng Quản lý chất lượng', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Phòng Công tác xã hội') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'PHONG_CONG_TAC_XA_HOI', N'Phòng Công tác xã hội', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Phòng Hành chính quản trị') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'PHONG_HANH_CHINH_QUAN_TRI', N'Phòng Hành chính quản trị', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Cơ xưởng') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'CO_XUONG', N'Cơ xưởng', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Công xa') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'CONG_XA', N'Công xa', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Tổ may') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'TO_MAY', N'Tổ may', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Bảo vệ') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'BAO_VE', N'Bảo vệ', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Dinh dưỡng') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_DINH_DUONG', N'Khoa Dinh dưỡng', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Dược') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_DUOC', N'Khoa Dược', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Huyết học') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_HUYET_HOC', N'Khoa Huyết học', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Hóa sinh') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_HOA_SINH', N'Khoa Hóa sinh', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Vi sinh') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_VI_SINH', N'Khoa Vi sinh', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Kiểm soát nhiễm khuẩn') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_KIEM_SOAT_NHIEM_KHUAN', N'Khoa Kiểm soát nhiễm khuẩn', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Giải phẫu bệnh') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_GIAI_PHAU_BENH', N'Khoa Giải phẫu bệnh', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Ngoại tổng hợp') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_NGOAI_TONG_HOP', N'Khoa Ngoại tổng hợp', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Ngoại thần kinh') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_NGOAI_THAN_KINH', N'Khoa Ngoại thần kinh', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Phẫu thuật trong ngày') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_PHAU_THUAT_TRONG_NGAY', N'Khoa Phẫu thuật trong ngày', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Thận niệu') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_THAN_NIEU', N'Khoa Thận niệu', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Bỏng - Chỉnh trực') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_BONG_CHINH_TRUC', N'Khoa Bỏng - Chỉnh trực', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Gây mê hồi sức') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_GAY_ME_HOI_SUC', N'Khoa Gây mê hồi sức', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa LCK TL lâm sàng - PHCN - YHCT') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_LCK_TL_LAM_SANG_PHCN_YHCT', N'Khoa LCK TL lâm sàng - PHCN - YHCT', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Sức khỏe trẻ em') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_SUC_KHOE_TRE_EM', N'Khoa Sức khỏe trẻ em', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Khám bệnh') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_KHAM_BENH', N'Khoa Khám bệnh', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Cấp cứu') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_CAP_CUU', N'Khoa Cấp cứu', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Thận nội tiết') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_THAN_NOI_TIET', N'Khoa Thận nội tiết', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Hô hấp 2 (tạm thời ngưng hoạt động)') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_HO_HAP_2_TAM_THOI_NGUNG_HOAT_DONG', N'Khoa Hô hấp 2 (tạm thời ngưng hoạt động)', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Hô hấp 1') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_HO_HAP_1', N'Khoa Hô hấp 1', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Nội tổng hợp') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_NOI_TONG_HOP', N'Khoa Nội tổng hợp', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Thần kinh') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_THAN_KINH', N'Khoa Thần kinh', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Nội 2 (tạm thời ngưng hoạt động)') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_NOI_2_TAM_THOI_NGUNG_HOAT_DONG', N'Khoa Nội 2 (tạm thời ngưng hoạt động)', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Tim mạch') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_TIM_MACH', N'Khoa Tim mạch', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Nội 1') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_NOI_1', N'Khoa Nội 1', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Hồi sức tích cực - Chống độc') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_HOI_SUC_TICH_CUC_CHONG_DOC', N'Khoa Hồi sức tích cực - Chống độc', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Sơ sinh') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_SO_SINH', N'Khoa Sơ sinh', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Hồi sức sơ sinh') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_HOI_SUC_SO_SINH', N'Khoa Hồi sức sơ sinh', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Nhiễm') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_NHIEM', N'Khoa Nhiễm', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Tiêu hóa') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_TIEU_HOA', N'Khoa Tiêu hóa', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Liên chuyên khoa') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_LIEN_CHUYEN_KHOA', N'Khoa Liên chuyên khoa', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Nội 3') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_NOI_3', N'Khoa Nội 3', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Chẩn đoán hình ảnh') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_CHAN_DOAN_HINH_ANH', N'Khoa Chẩn đoán hình ảnh', 0, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Ung bướu huyết học') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_UNG_BUOU_HUYET_HOC', N'Khoa Ung bướu huyết học', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Điều trị ban ngày') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_DIEU_TRI_BAN_NGAY', N'Khoa Điều trị ban ngày', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Gan, mật, tụy và ghép gan') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_GAN_MAT_TUY_VA_GHEP_GAN', N'Khoa Gan, mật, tụy và ghép gan', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Phẫu thuật HSTC TM-LN') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_PHAU_THUAT_HSTC_TM_LN', N'Khoa Phẫu thuật HSTC TM-LN', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Hồi sức tích cực Nhiễm') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'HOI_SUC_TICH_CUC_NHIEM', N'Hồi sức tích cực Nhiễm', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Công ty VietRad') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'CONG_TY_VIETRAD', N'Công ty VietRad', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Công Ty LISSOFT') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'CONG_TY_LISSOFT', N'Công Ty LISSOFT', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Công ty OH') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'CONG_TY_OH', N'Công ty OH', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Chất lượng cao CLC') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'CHAT_LUONG_CAO_CLC', N'Chất lượng cao CLC', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Khoa Test') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA TEST13090', N'Khoa Test', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Test Dup Check Dept') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'TEST_DUPCHECK', N'Test Dup Check Dept', 0, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Công đoàn') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'CONG_DOAN', N'Công đoàn', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'Thí sinh ngoài') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'THI_SINH_NGOAI', N'Thí sinh ngoài', 1, SYSUTCDATETIME());
IF NOT EXISTS (SELECT 1 FROM [Departments] WHERE DepartmentName = N'test') INSERT INTO [Departments] (DeptCode, DepartmentName, Status, CreatedAt) VALUES (N'KHOA_TEST1', N'test', 1, SYSUTCDATETIME());
GO
