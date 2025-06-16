import React, { useState } from 'react';
import { saveAs } from "file-saver";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import html2canvas from "html2canvas";
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from "docx";
import { Download as DownloadIcon } from "@mui/icons-material";
import { Button, Menu, MenuItem } from "@mui/material";

// Helper function to format date for filenames
const formatDate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}`;
};

export const MainExportButton = ({ data }) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const dateString = formatDate();

  const handleClick = (e) => setAnchorEl(e.currentTarget);
  const handleClose = () => setAnchorEl(null);

  const exportToExcel = () => {
    try {
      // Create worksheets for different data types
      const journalistWS = XLSX.utils.json_to_sheet(data?.journalistArticleStats || []);
      const messageWS = XLSX.utils.json_to_sheet(data?.messageStats || []);
      const articleWS = XLSX.utils.json_to_sheet(data?.articleStats || []);
      const categoryWS = XLSX.utils.json_to_sheet(data?.categoryStats || []);

      // Create workbook with multiple sheets
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, journalistWS, "Journalists");
      XLSX.utils.book_append_sheet(workbook, messageWS, "Messages");
      XLSX.utils.book_append_sheet(workbook, articleWS, "Articles");
      XLSX.utils.book_append_sheet(workbook, categoryWS, "Categories");

      // Generate Excel file
      const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
      const blob = new Blob([excelBuffer], { type: "application/octet-stream" });
      saveAs(blob, `reports_${dateString}.xlsx`);
    } catch (error) {
      console.error("Error exporting to Excel:", error);
      alert("Failed to export to Excel. Please try again.");
    }
  };

  const exportToPDF = async () => {
    try {
      const doc = new jsPDF('p', 'pt', 'a4');
      
      // Add title
      doc.setFontSize(18);
      doc.text("News Analytics Dashboard Report", 40, 40);
      doc.setFontSize(12);
      doc.text(`Generated on: ${new Date().toLocaleString()}`, 40, 60);
      
      // Add journalist performance table
      doc.setFontSize(14);
      doc.text("Journalist Performance", 40, 90);
      autoTable(doc, {
        startY: 100,
        head: [['Name', 'Total Articles', 'Verified', 'Pending']],
        body: (data?.journalistArticleStats || []).map(j => [
          j.name,
          j.total_articles || 0,
          j.verified || 0,
          j.pending || 0
        ]),
        theme: 'grid',
        headStyles: { fillColor: [63, 81, 181] } // MUI primary color
      });

      // Add message stats
      doc.setFontSize(14);
      doc.text("Message Verification Status", 40, doc.lastAutoTable.finalY + 30);
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 40,
        head: [['Status', 'Count']],
        body: Object.entries(data?.verificationStats || {}).map(([key, value]) => [
          key.charAt(0).toUpperCase() + key.slice(1),
          value
        ]),
        theme: 'grid',
        headStyles: { fillColor: [63, 81, 181] }
      });

      // Add category stats if available
      if (data?.categoryStats?.length) {
        doc.setFontSize(14);
        doc.text("Category Distribution", 40, doc.lastAutoTable.finalY + 30);
        autoTable(doc, {
          startY: doc.lastAutoTable.finalY + 40,
          head: [['Category', 'Count']],
          body: data.categoryStats.map(c => [c.name, c.count]),
          theme: 'grid',
          headStyles: { fillColor: [63, 81, 181] }
        });
      }

      // Save the PDF
      doc.save(`reports_${dateString}.pdf`);
    } catch (error) {
      console.error("Error exporting to PDF:", error);
      alert("Failed to export to PDF. Please try again.");
    }
  };

  const exportToWord = async () => {
    try {
      const doc = new Document({
        sections: [
          {
            properties: {},
            children: [
              // Title
              new Paragraph({
                text: "News Analytics Dashboard Report",
                heading: HeadingLevel.HEADING_1,
                spacing: { after: 200 }
              }),
              
              // Date
              new Paragraph({
                text: `Generated on: ${new Date().toLocaleString()}`,
                spacing: { after: 400 }
              }),
              
              // Journalist Performance
              new Paragraph({
                text: "Journalist Performance",
                heading: HeadingLevel.HEADING_2,
                spacing: { after: 200 }
              }),
              
              // Journalist table (as paragraphs)
              ...(data?.journalistArticleStats || []).flatMap(j => [
                new Paragraph({
                  text: `${j.name}:`,
                  spacing: { after: 100 },
                  children: [
                    new TextRun({
                      text: ` Articles: ${j.total_articles || 0}`,
                      bold: true
                    }),
                    new TextRun({
                      text: ` | Verified: ${j.verified || 0}`,
                      bold: true,
                      color: "4CAF50" // Green
                    }),
                    new TextRun({
                      text: ` | Pending: ${j.pending || 0}`,
                      bold: true,
                      color: "FF9800" // Orange
                    })
                  ]
                })
              ]),
              
              // Message Stats
              new Paragraph({
                text: "Message Verification Status",
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 400, after: 200 }
              }),
              
              ...Object.entries(data?.verificationStats || {}).map(([key, value]) => 
                new Paragraph({
                  text: `${key.charAt(0).toUpperCase() + key.slice(1)}: ${value}`,
                  spacing: { after: 100 }
                })
              ),
              
              // Category Stats if available
              ...(data?.categoryStats?.length ? [
                new Paragraph({
                  text: "Category Distribution",
                  heading: HeadingLevel.HEADING_2,
                  spacing: { before: 400, after: 200 }
                }),
                
                ...data.categoryStats.map(c => 
                  new Paragraph({
                    text: `${c.name}: ${c.count}`,
                    spacing: { after: 100 }
                  })
                )
              ] : [])
            ]
          }
        ]
      });

      const blob = await Packer.toBlob(doc);
      saveAs(blob, `reports_${dateString}.docx`);
    } catch (error) {
      console.error("Error exporting to Word:", error);
      alert("Failed to export to Word. Please try again.");
    }
  };

  return (
    <>
      <Button
        variant="contained"
        startIcon={<DownloadIcon />}
        onClick={handleClick}
      >
        Export
      </Button>
      <Menu 
        anchorEl={anchorEl} 
        open={Boolean(anchorEl)} 
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem onClick={() => { handleClose(); exportToPDF(); }}>Export to PDF</MenuItem>
        <MenuItem onClick={() => { handleClose(); exportToExcel(); }}>Export to Excel</MenuItem>
        <MenuItem onClick={() => { handleClose(); exportToWord(); }}>Export to Word</MenuItem>
      </Menu>
    </>
  );
};