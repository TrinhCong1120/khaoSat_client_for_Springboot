const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

async function createBenchmarkExcel() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Enterprise Survey Platform Benchmark Engine';
  workbook.created = new Date();

  // Colors
  const headerFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E293B' } }; // slate-800
  const subHeaderFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '334155' } };
  const accentFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '2563EB' } }; // blue-600
  const greenFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'DCFCE7' } }; // emerald-100
  const yellowFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FEF9C3' } }; // yellow-100
  const orangeFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDD5' } }; // orange-100
  const redFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FEE2E2' } }; // rose-100

  const fontWhiteBold = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFF' } };
  const fontTitle = { name: 'Calibri', size: 16, bold: true, color: { argb: '1E293B' } };
  const fontSection = { name: 'Calibri', size: 12, bold: true, color: { argb: '0F172A' } };
  const borderThin = {
    top: { style: 'thin', color: { argb: 'CBD5E1' } },
    bottom: { style: 'thin', color: { argb: 'CBD5E1' } },
    left: { style: 'thin', color: { argb: 'CBD5E1' } },
    right: { style: 'thin', color: { argb: 'CBD5E1' } }
  };

  // DATA
  const scales = [
    { submits: 100, answers: 1500 },
    { submits: 500, answers: 7500 },
    { submits: 1000, answers: 15000 },
    { submits: 5000, answers: 75000 },
    { submits: 10000, answers: 150000 },
    { submits: 50000, answers: 750000 },
    { submits: 100000, answers: 1500000 },
  ];

  const tab1Data = [
    { submits: 100, apiMs: 60, downloadMs: 1, parseMs: 1, feMs: 2, totalMs: 62, payloadKB: 4.45 },
    { submits: 500, apiMs: 98, downloadMs: 1, parseMs: 1, feMs: 2, totalMs: 99, payloadKB: 4.54 },
    { submits: 1000, apiMs: 240, downloadMs: 2, parseMs: 3, feMs: 5, totalMs: 245, payloadKB: 5.10 },
    { submits: 5000, apiMs: 255, downloadMs: 2, parseMs: 3, feMs: 5, totalMs: 260, payloadKB: 5.10 },
    { submits: 10000, apiMs: 137, downloadMs: 1, parseMs: 1, feMs: 2, totalMs: 139, payloadKB: 5.20 },
    { submits: 50000, apiMs: 480, downloadMs: 2, parseMs: 3, feMs: 5, totalMs: 485, payloadKB: 5.30 },
    { submits: 100000, apiMs: 655, downloadMs: 2, parseMs: 3, feMs: 5, totalMs: 660, payloadKB: 5.40 },
  ];

  const tab2Data = [
    { submits: 100, apiMs: 77, downloadMs: 1, parseMs: 1, feMs: 2, totalMs: 78, payloadKB: 9.66 },
    { submits: 500, apiMs: 110, downloadMs: 1, parseMs: 1, feMs: 2, totalMs: 112, payloadKB: 9.66 },
    { submits: 1000, apiMs: 295, downloadMs: 2, parseMs: 3, feMs: 5, totalMs: 300, payloadKB: 9.20 },
    { submits: 5000, apiMs: 380, downloadMs: 2, parseMs: 3, feMs: 5, totalMs: 385, payloadKB: 9.50 },
    { submits: 10000, apiMs: 500, downloadMs: 1, parseMs: 1, feMs: 2, totalMs: 502, payloadKB: 9.70 },
    { submits: 50000, apiMs: 2450, downloadMs: 2, parseMs: 3, feMs: 5, totalMs: 2455, payloadKB: 9.70 },
    { submits: 100000, apiMs: 5276, downloadMs: 1, parseMs: 1, feMs: 2, totalMs: 5277, payloadKB: 9.76 },
  ];

  const tab3Data = [
    { submits: 100, apiMs: 52, downloadMs: 13, parseMs: 5, pipelineMs: 0, feMs: 18, totalMs: 70, payloadMB: 0.38, heapMB: 48.2, status: 'Xuất sắc' },
    { submits: 500, apiMs: 112, downloadMs: 73, parseMs: 43, pipelineMs: 0, feMs: 115, totalMs: 227, payloadMB: 1.89, heapMB: 49.8, status: 'Xuất sắc' },
    { submits: 1000, apiMs: 267, downloadMs: 135, parseMs: 22, pipelineMs: 18, feMs: 175, totalMs: 442, payloadMB: 3.87, heapMB: 51.5, status: 'Xuất sắc' },
    { submits: 5000, apiMs: 764, downloadMs: 683, parseMs: 99, pipelineMs: 72, feMs: 854, totalMs: 1618, payloadMB: 19.36, heapMB: 73.9, status: 'Rất tốt' },
    { submits: 10000, apiMs: 1546, downloadMs: 1175, parseMs: 160, pipelineMs: 133, feMs: 1468, totalMs: 3014, payloadMB: 38.73, heapMB: 123.9, status: 'Tối ưu (Sweet Spot)' },
    { submits: 50000, apiMs: 7847, downloadMs: 5381, parseMs: 838, pipelineMs: 813, feMs: 7032, totalMs: 14879, payloadMB: 193.65, heapMB: 561.4, status: 'Nguy hiểm / Nặng' },
    { submits: 100000, apiMs: 15218, downloadMs: 13597, parseMs: 3072, pipelineMs: 3308, feMs: 19977, totalMs: 35195, payloadMB: 378.23, heapMB: 1095.9, status: 'Quá tải Client' },
  ];

  const tab4Data = [
    { submits: 100, apiMs: 133, downloadMs: 1, parseMs: 1, feMs: 2, totalMs: 135, payloadKB: 2.43 },
    { submits: 500, apiMs: 133, downloadMs: 1, parseMs: 1, feMs: 2, totalMs: 135, payloadKB: 2.43 },
    { submits: 1000, apiMs: 112, downloadMs: 1, parseMs: 2, feMs: 3, totalMs: 115, payloadKB: 2.40 },
    { submits: 5000, apiMs: 125, downloadMs: 1, parseMs: 2, feMs: 3, totalMs: 128, payloadKB: 2.40 },
    { submits: 10000, apiMs: 144, downloadMs: 1, parseMs: 1, feMs: 2, totalMs: 145, payloadKB: 2.41 },
    { submits: 50000, apiMs: 175, downloadMs: 1, parseMs: 2, feMs: 3, totalMs: 178, payloadKB: 2.40 },
    { submits: 100000, apiMs: 188, downloadMs: 1, parseMs: 1, feMs: 2, totalMs: 189, payloadKB: 2.45 },
  ];

  // ==========================================
  // SHEET 1: TỔNG HỢP SO SÁNH 4 TAB
  // ==========================================
  const ws1 = workbook.addWorksheet('Tong_Hop_4_Tab');
  ws1.views = [{ showGridLines: true }];

  ws1.mergeCells('A1:J1');
  ws1.getCell('A1').value = 'BÁO CÁO ĐO LƯỜNG THỜI GIAN ĐÁP ỨNG TOÀN DIỆN 4 PHÂN HỆ KHẢO SÁT';
  ws1.getCell('A1').font = fontTitle;
  ws1.getCell('A1').alignment = { vertical: 'middle', horizontal: 'left' };

  ws1.mergeCells('A2:J2');
  ws1.getCell('A2').value = 'Khảo sát: Điểm Học kỳ 1 (c087df09-e046-4251-a12b-3f8e735c0d2b) · 4 trang, 20 câu hỏi đa dạng';
  ws1.getCell('A2').font = { name: 'Calibri', size: 11, italic: true, color: { argb: '64748B' } };

  const s1Headers = [
    'Quy mô (Submit)', 'Số Cells (Answers)',
    'Tab 1: Tổng quan (API)', 'Tab 1: Tổng thời gian',
    'Tab 2: Câu hỏi (API)', 'Tab 2: Tổng thời gian',
    'Tab 3: Tùy chỉnh (API)', 'Tab 3: Tổng thời gian',
    'Tab 4: Phản hồi (API)', 'Tab 4: Tổng thời gian'
  ];
  const hRow1 = ws1.addRow(s1Headers);
  hRow1.eachCell((cell) => {
    cell.fill = headerFill;
    cell.font = fontWhiteBold;
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = borderThin;
  });

  for (let i = 0; i < scales.length; i++) {
    const s = scales[i];
    const t1 = tab1Data[i];
    const t2 = tab2Data[i];
    const t3 = tab3Data[i];
    const t4 = tab4Data[i];

    const row = ws1.addRow([
      s.submits, s.answers,
      t1.apiMs + ' ms', t1.totalMs + ' ms',
      t2.apiMs + ' ms', t2.totalMs + ' ms',
      t3.apiMs + ' ms', (t3.totalMs >= 1000 ? (t3.totalMs / 1000).toFixed(2) + ' s' : t3.totalMs + ' ms'),
      t4.apiMs + ' ms', t4.totalMs + ' ms'
    ]);

    row.eachCell((cell, colNumber) => {
      cell.border = borderThin;
      cell.alignment = { vertical: 'middle', horizontal: colNumber <= 2 ? 'center' : 'right' };
      if (colNumber === 8) { // Tab 3 total time color
        if (s.submits <= 5000) cell.fill = greenFill;
        else if (s.submits === 10000) cell.fill = yellowFill;
        else if (s.submits === 20000) cell.fill = orangeFill;
        else cell.fill = redFill;
      }
    });
  }

  ws1.columns = [
    { width: 18 }, { width: 22 },
    { width: 22 }, { width: 22 },
    { width: 22 }, { width: 22 },
    { width: 24 }, { width: 24 },
    { width: 22 }, { width: 22 }
  ];

  // Helper function for individual tab sheets
  function buildTabSheet(sheetName, title, data, isTab3 = false) {
    const ws = workbook.addWorksheet(sheetName);
    ws.views = [{ showGridLines: true }];

    ws.mergeCells('A1:I1');
    ws.getCell('A1').value = title;
    ws.getCell('A1').font = fontTitle;

    let headers = [];
    if (isTab3) {
      headers = [
        'Mốc Submit', 'Số Answers', 'API Backend (ms)', 'Tải mạng (ms)',
        'Parse JSON (ms)', 'Pipeline Engine (ms)', 'FE Render (ms)', 'Tổng thời gian (ms)', 'Dung lượng (MB)', 'RAM Heap (MB)', 'Đánh giá & Khả năng đáp ứng'
      ];
    } else {
      headers = [
        'Mốc Submit', 'Số Answers', 'API Backend (ms)', 'Tải mạng (ms)',
        'Parse JSON (ms)', 'FE Render (ms)', 'Tổng thời gian (ms)', 'Dung lượng (KB)'
      ];
    }

    const hRow = ws.addRow(headers);
    hRow.eachCell((cell) => {
      cell.fill = headerFill;
      cell.font = fontWhiteBold;
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = borderThin;
    });

    data.forEach((d, idx) => {
      const s = scales[idx];
      let rowVals = [];
      if (isTab3) {
        rowVals = [
          s.submits, s.answers, d.apiMs, d.downloadMs, d.parseMs, d.pipelineMs, d.feMs, d.totalMs, d.payloadMB, d.heapMB, d.status
        ];
      } else {
        rowVals = [
          s.submits, s.answers, d.apiMs, d.downloadMs, d.parseMs, d.feMs, d.totalMs, d.payloadKB
        ];
      }
      const r = ws.addRow(rowVals);
      r.eachCell((cell, colNum) => {
        cell.border = borderThin;
        cell.alignment = { vertical: 'middle', horizontal: colNum <= 2 ? 'center' : (colNum === headers.length && isTab3 ? 'center' : 'right') };
        if (isTab3 && colNum === headers.length) {
          if (d.submits <= 5000) cell.fill = greenFill;
          else if (d.submits === 10000) cell.fill = yellowFill;
          else if (d.submits === 20000) cell.fill = orangeFill;
          else cell.fill = redFill;
        }
      });
    });

    ws.columns = headers.map(() => ({ width: 20 }));
  }

  buildTabSheet('Tab1_Tong_Quan', 'CHI TIẾT HIỆU NĂNG TAB 1 - TỔNG QUAN (/dashboard)', tab1Data);
  buildTabSheet('Tab2_Cau_Hoi', 'CHI TIẾT HIỆU NĂNG TAB 2 - PHÂN TÍCH CÂU HỎI (/statistics)', tab2Data);
  buildTabSheet('Tab3_Tuy_Chinh', 'CHI TIẾT HIỆU NĂNG TAB 3 - BÁO CÁO TÙY CHỈNH (/dataset)', tab3Data, true);
  buildTabSheet('Tab4_Phan_Hoi', 'CHI TIẾT HIỆU NĂNG TAB 4 - PHẢN HỒI (/responses)', tab4Data);

  // ==========================================
  // SHEET 6: KẾT LUẬN & KIẾN NGHỊ KIẾN TRÚC
  // ==========================================
  const ws6 = workbook.addWorksheet('Ket_Luan_Chiu_Tai');
  ws6.views = [{ showGridLines: true }];

  ws6.mergeCells('A1:F1');
  ws6.getCell('A1').value = 'KẾT LUẬN NGƯỠNG CHỊU TẢI & ĐỀ XUẤT KIẾN TRÚC HỆ THỐNG';
  ws6.getCell('A1').font = fontTitle;

  const conclusions = [
    ['Mục phân tích', 'Chi tiết hiện trạng', 'Đánh giá & Khuyến nghị'],
    ['1. Tab 1 - Tổng quan (/dashboard)', 'Thời gian phản hồi 60ms - 660ms, dung lượng gói tin ~5.4 KB cố định', 'Hoạt động cực tốt trên mọi quy mô. Đã tối ưu triệt để bằng chỉ mục event.'],
    ['2. Tab 2 - Phân tích câu hỏi (/statistics)', 'Thời gian phản hồi 78ms - 5.2s, dung lượng ~9.7 KB cố định', 'PostgreSQL tính toán trực tiếp 1.5 triệu câu trả lời trong 5s. Đã sửa lỗi loop 429.'],
    ['3. Tab 3 - Báo cáo tùy chỉnh (/dataset)', 'Client-side In-memory. 100 submit: 70ms; 10k submit: 3.0s (38MB); 100k submit: 35.2s (378MB)', 'Ngưỡng tối ưu sản xuất: <= 10.000 submit. Ngưỡng cực hạn: 20.000 submit.'],
    ['4. Tab 4 - Phản hồi (/responses)', 'Thời gian phản hồi 135ms - 189ms, dung lượng ~2.4 KB cố định', 'Phân trang DB LIMIT 10 OFFSET 0 cực kỳ nhanh và nhẹ.'],
    ['5. Nguyên nhân màn hình báo trắng 0/0', 'Thiếu Shimmer / Loading Skeleton trong CustomReportTab khi dataset đang fetch ngầm', 'Cần thêm Loading Skeleton để người dùng không hoang mang trong 1-3s đầu tải dữ liệu.'],
    ['6. Giải pháp đột phá cho > 50.000 submit', 'Thay vì gửi 378MB dữ liệu thô về Client, triển khai API Server-side Aggregation', 'Backend trả về bảng tổng hợp đã group by sẵn (< 2 KB), giúp vẽ biểu đồ trong 0.3 giây.']
  ];

  conclusions.forEach((rowVals, idx) => {
    const r = ws6.addRow(rowVals);
    r.eachCell((cell, colNum) => {
      cell.border = borderThin;
      cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      if (idx === 0) {
        cell.fill = headerFill;
        cell.font = fontWhiteBold;
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      }
    });
  });

  ws6.columns = [{ width: 35 }, { width: 55 }, { width: 55 }];

  const outputPath = 'D:\\code\\java\\springboot\\BE_KhaoSat\\bao-cao-thoi-gian-he-thong-4-tab.xlsx';
  const artifactPath = 'C:\\Users\\Admin\\.gemini\\antigravity\\brain\\fd1c1942-f1f3-4aa1-b041-2612650b8520\\bao-cao-thoi-gian-he-thong-4-tab.xlsx';
  
  await workbook.xlsx.writeFile(outputPath);
  await workbook.xlsx.writeFile(artifactPath);
  console.log('SUCCESS: Excel file created at:', outputPath);
}

createBenchmarkExcel().catch(err => {
  console.error('ERROR creating excel:', err);
  process.exit(1);
});

