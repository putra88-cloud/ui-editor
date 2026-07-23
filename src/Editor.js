import * as React from 'react';
import { useEffect, useState, useRef } from 'react';
import { registerLicense } from '@syncfusion/ej2-base';
registerLicense('Ngo9BigBOggjHTQxAR8/V1NMaF1cXGFCf1FpRmJGdld5fUVHYVZUTXxaS00DNHVRdkdmWXxcdXRWRmBYWUJ0X0s=');

import { DocumentEditorContainerComponent, Toolbar } from '@syncfusion/ej2-react-documenteditor';
import './index.css';
import { TitleBar } from './title-bar';
import { replaceVariablesWithSfdtBlocks } from "./replaceVariablesWithSfdtBlocks";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { get } from "./api";

DocumentEditorContainerComponent.Inject(Toolbar);

const TableFormatView = () => {
  const container = useRef(null);
  const dropTargetRef = useRef(null);
  const imageInputRef = useRef(null);
  let titleBar;
  const hostUrl =
    "https://services.syncfusion.com/react/production/api/documenteditor/";

  const defaultDocument = {
    sections: [
      {
        blocks: [
          {
            paragraphFormat: {},
            characterFormat: {},
            inlines: [{ text: "" }],
          },
        ],
      },
    ],
  };

  // --------------------------------------------
  // Fungsi untuk ambil parameter sfdt dari URL
  // --------------------------------------------
  const param = new URLSearchParams(window.location.search);
  const templateId = param.get('key');
  const projectId = param.get('project')
  const [variables, setVariables] = useState([]);
  const [selectedVar, setSelectedVar] = useState(null);
  const [editValue, setEditValue] = useState("");

  const { data: template, isLoading: tempLoading } = useQuery({
    queryKey: ["template", templateId],
    queryFn: () => get(`/api-audit/v1.0/templates/search/?_id=${templateId}`),
    enabled: !!templateId,
  });

  const { data: report, isLoading } = useQuery({
    queryKey: ["report", projectId],
    queryFn: () => get(`/api-audit/v1.0/report/search/?project_id=${projectId}&template_id=${templateId}`),
    enabled: !!projectId,
  });
  
  useEffect(() => {
    const editor = container.current?.documentEditor;
    if (!editor) return;

    if (!tempLoading && templateId) {
      setVariables(template?.[0].variables)
      editor.documentName = template?.[0]?.title
      editor.open(template?.[0]?.sfdt);
    } else {
      console.log("ℹ️ Tidak ada SFDT di URL, memuat dokumen kosong");
      editor.open(JSON.stringify(defaultDocument));
    }
    
    if(!isLoading && projectId){
      setVariables(report?.[0].variables)
    }
   
    editor.documentEditorSettings.showRuler = true;
    editor.resize();
  }, [template, report, isLoading, tempLoading]);
  // ----------------------------------------------------------------------------------------------


    // Form tambah variabel
    const [showAddForm, setShowAddForm] = useState(false);
    const [newVar, setNewVar] = useState({ label: "", key: "", value: "" });

  // ----------------------------
  // fungsi: mengganti semua token di SFDT dengan nilai variabel
  // ----------------------------
  // const renderVariableValues = () => {
  //   const editor = container.current?.documentEditor;
  //   if (!editor) return;
  
  //   let sfdt = editor.serialize();
  
  //   variables.forEach((variable) => {
  //     if (variable.key === "table") {
  //       // HTML → DOM
  //       const parser = new DOMParser();
  //       const doc = parser.parseFromString(variable.value, "text/html");
  //       const table = doc.querySelector("table");
  
  //       if (table) {
  //         const rows = table.querySelectorAll("tr");
  //         const rowCount = rows.length;
  //         const colCount = rows[0].querySelectorAll("th, td").length;
  
  //         // Insert table di posisi {{table}}
  //         editor.selection.selectPosition(
  //           sfdt.indexOf(`{{${variable.key}}}`),
  //           sfdt.indexOf(`{{${variable.key}}}`) + variable.key.length + 4
  //         );
  
  //         editor.editorModule.insertTable(rowCount, colCount);
  
  //         // Isi cell
  //         rows.forEach((row, rIndex) => {
  //           const cells = row.querySelectorAll("th, td");
  
  //           cells.forEach((cell, cIndex) => {
  //             editor.selection.moveToCell(rIndex, cIndex);
  //             editor.editorModule.insertText(cell.textContent || "");
  //           });
  //         });
  
  //         // Hapus token template {{table}}
  //         sfdt = sfdt.replace(`{{${variable.key}}}`, "");
  //       }
  //     } else {
  //       // Normal replace untuk teks biasa
  //       const re = new RegExp(`\\{\\{${variable.key}\\}\\}`, "g");
  //       sfdt = sfdt.replace(re, variable.value);
  //     }
  //   });
  
  //   try {
  //     editor.open(sfdt, "Html");
  //   } catch (err) {
  //     console.error("Gagal open SFDT setelah replace:", err);
  //   }
  // };
  
  const renderVariableValues = () => {
    const editor = container.current?.documentEditor;
    if (!editor) return;

    let sfdt = editor.serialize(); 

    variables.forEach((v) => {

      // pengecekan lebih
      // const isHtmlTable = typeof v.value === "string" && /<table[\s\S]*?>[\s\S]*?<\/table>/i.test(v.value);
      // if (isHtmlTable) {
      //   return;
      // }

      if (typeof v.value === "string" && v.value.includes("<table")) {
        return; 
      }
      const re = new RegExp(`\\{\\{${v.key}\\}\\}`, "g");
      sfdt = sfdt.replace(re, v.value);
    });

    const finalSfdt = replaceVariablesWithSfdtBlocks(JSON.parse(sfdt), variables);

    try {
      editor.open(finalSfdt);
    } catch (err) {
      console.error("Gagal open SFDT setelah replace:", err);
    }
  };

  // ----------------------------
  // created handler: aman dipanggil saat editor siap
  // - setup drag/drop
  // - setup selectionChange untuk detect token yg dipilih
  // ----------------------------
  const handleCreated = () => {
    const editorInstance = container.current?.documentEditor;
    if (!editorInstance) return;

    // pilih target drop: prioritas ke element container (id="container"), lalu viewer canvas parent, lalu editor body
    const targetElement =
      document.getElementById('container') ||
      editorInstance.viewer?.containerCanvas?.parentElement ||
      document.getElementById('documenteditor_container_body') ||
      document.body;

    if (!targetElement) return;

    // buat handler lokal supaya bisa di-remove nantinya
    const onDragOver = (e) => {
      e.preventDefault();
      // beri umpan balik kursor
      e.dataTransfer.dropEffect = 'copy';
    };

    const onDrop = (e) => {
      e.preventDefault();
      const token = e.dataTransfer.getData("text/plain");
      if (!token) return;
      // pastikan editor fokus agar insertText masuk pada posisi kursor
      try {
        editorInstance.focusIn();
        // jika ingin insert di posisi kursor: insertText sudah melakukan itu
        editorInstance.editor.insertText(token);
        // format agar terlihat
        editorInstance.selection.characterFormat.highlightColor = "#FFF59D";
        editorInstance.selection.characterFormat.bold = true;
        editorInstance.selection.characterFormat.fontColor = "#BF360C";
      } catch (err) {
        console.error("Insert token gagal:", err);
      }
    };

    // tambahkan listener
    targetElement.addEventListener('dragover', onDragOver);
    targetElement.addEventListener('drop', onDrop);

    // simpan untuk cleanup
    dropTargetRef.current = {
      el: targetElement,
      onDragOver,
      onDrop
    };

    // selectionChange detect token selection (double click / select)
    editorInstance.selectionChange = function () {
      try {
        const selText = editorInstance.selection.text;
        if (!selText) return;
        const m = selText.match(/^\{\{([a-zA-Z0-9_-]+)\}\}$/);
        if (m) {
          const key = m[1];
          const v = variables.find((x) => x.key === key);
          if (v) {
            setSelectedVar(v);
            setEditValue(v.value ?? "");
            return;
          }
        }
      } catch (err) {
        console.warn("selectionChange error:", err);
      }
    };
  };

  // cleanup saat component unmount
  useEffect(() => {
    return () => {
      const d = dropTargetRef.current;
      if (d && d.el) {
        try {
          d.el.removeEventListener('dragover', d.onDragOver);
          d.el.removeEventListener('drop', d.onDrop);
        } catch (err) {
          // ignore
        }
      }
    };
  }, []);


    // ----------------------------
    // drag start handler for sidebar items
    // ----------------------------
    const handleDragStart = (e, token) => {
        try {
          e.dataTransfer.setData("text/plain", token);
          e.dataTransfer.effectAllowed = 'copy';
        } catch (err) {
          // browser may restrict in some contexts
          console.warn('dragStart warning', err);
        }
    };
 
    // ----------------------------
    // toolbar save handler
    // ----------------------------
    const handleToolbarClick = (args) => {
        // Tombol Insert Gambar custom (icon Image di toolbar atas)
        if (args?.item?.id === "insert_image_custom") {
          triggerImageUpload();
          return;
        }

        // Hanya tombol Save yang boleh menyimpan
        if (args?.item?.id && args.item.id !== "save") {
          return;
        }

        if (templateId) {
          const sfdt = container.current.documentEditor.serialize();
          const data = {
            sfdt,
            variables
          };
          fetch(`https://api-service.mutuapps.com/api-audit/v1.0/templates/update/?_id=${templateId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          })
            .then((res) => res.json())
            .then(() => alert("✅ Dokumen update!"))
            .catch((err) => console.error("❌ Gagal update:", err));
        } else {
          const sfdt = container.current.documentEditor.serialize();
          const data = {
            "type": "sfdt",
            "title": 'title',
            "description": "",
            "file": {},
            "access": [
              {
                "email": "rizki@mutucertification.com",
                "name": "Rizki Ananta",
                "role": [
                  {
                    "name": "all"
                  }
                ]
              }
            ],
            sfdt,
            variables
          };
          fetch("https://api-service.mutuapps.com/api-audit/v1.0/templates/create", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          })
            .then((res) => res.json())
            .then(() => alert("✅ Dokumen tersimpan!"))
            .catch((err) => console.error("❌ Gagal simpan:", err));
      }
    };

    // ----------------------------
    // Simpan edit variabel (dari popup)
    // ----------------------------
    const saveVariableEdit = () => {
        if (!selectedVar) return;
        setVariables((prev) =>
        prev.map((v) => (v.key === selectedVar.key ? { ...v, value: editValue } : v))
        );
        setSelectedVar(null);

        // Pilihan: langsung render perubahan ke dokumen (otomatis replace)
        // Jika ingin tidak otomatis, hapus baris ini
        renderVariableValues();
    };
  // ------------------------------------------------------------------------------------------------------------------

  const onLoadDefault = () => {
    const editor = container.current.documentEditor;
    //editor.open(JSON.stringify(defaultDocument));
    editor.documentName = "Untitled";
    editor.documentEditorSettings.showRuler = true;
    titleBar.updateDocumentTitle();

    editor.documentChange = () => {
      titleBar.updateDocumentTitle();
      editor.focusIn();
    };
  };

  const renderComplete = () => {
    const editor = container.current.documentEditor;
    window.onbeforeunload = function () {
      return "Want to save your changes?";
    };

    editor.pageOutline = "#E0E0E0";
    editor.acceptTab = true;
    editor.resize();

    titleBar = new TitleBar(
      document.getElementById("documenteditor_titlebar"),
      editor,
      true
    );

    // Hilangkan tombol bawaan New, Open, dan Image (dropdown bawaan)
    const toolbar = container.current.toolbarModule;
    toolbar.toolbar.items = toolbar.toolbar.items.filter(
      (item) =>
        item.text !== "New" &&
        item.text !== "Open" &&
        item.id !== "container_toolbar_image"
    );

    // Tambahkan tombol custom Save + Insert Gambar (icon & label Image tetap)
    toolbar.toolbar.addItems(
      [
        {
          id: "save",
          text: "Save",
          tooltipText: "Save SFDT",
          prefixIcon: "e-save",
        },
        {
          id: "insert_image_custom",
          text: "Image",
          tooltipText: "Insert Gambar",
          prefixIcon: "e-de-ctnr-image",
        },
      ],
      0
    );

    // Muat dokumen kosong
    onLoadDefault();
  };

  useEffect(() => {
    setTimeout(() => {
        if (container.current && container.current.documentEditor) {
          renderComplete();
        }
      }, 50);
  }, []);

  // ----------------------------
  // Fitur Insert Gambar ke body page
  // ----------------------------
  // Membuka file picker
  const triggerImageUpload = () => {
    const editorInstance = container.current?.documentEditor;
    if (!editorInstance) {
      alert("Editor belum siap.");
      return;
    }
    imageInputRef.current?.click();
  };

  // Setelah file dipilih: baca -> base64 -> hitung dimensi -> insert di kursor
  const handleImageSelected = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("File yang dipilih bukan gambar.");
      e.target.value = "";
      return;
    }

    const editorInstance = container.current?.documentEditor;
    if (!editorInstance) return;

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result; // data URL: data:image/...;base64,....

      // Ambil dimensi asli untuk menjaga rasio, lalu skala agar muat di halaman
      const img = new Image();
      img.onload = () => {
        // Lebar area konten halaman (px) — batasi agar tidak melebihi margin
        const maxWidth = 500;
        let width = img.naturalWidth || maxWidth;
        let height = img.naturalHeight || maxWidth;

        if (width > maxWidth) {
          const ratio = maxWidth / width;
          width = maxWidth;
          height = Math.round(height * ratio);
        }

        try {
          editorInstance.focusIn();
          // insertImage(base64, width, height)
          editorInstance.editor.insertImage(base64, width, height);
        } catch (err) {
          console.error("Gagal insert gambar:", err);
          alert("Gagal menyisipkan gambar.");
        }
      };
      img.onerror = () => {
        // Fallback: tetap insert tanpa dimensi eksplisit
        try {
          editorInstance.focusIn();
          editorInstance.editor.insertImage(base64);
        } catch (err) {
          console.error("Gagal insert gambar (fallback):", err);
        }
      };
      img.src = base64;
    };
    reader.readAsDataURL(file);

    // reset agar file yang sama bisa dipilih lagi
    e.target.value = "";
  };

  // ----------------------------
  // Fitur Tambah Variabel
  // ----------------------------
  const handleAddVariable = () => {
    if (!newVar.key || !newVar.label) {
      alert("Isi nama dan label variabel!");
      return;
    }

    const token = `{{${newVar.key}}}`;
    setVariables((prev) => [...prev, { ...newVar, token }]);
    setNewVar({ label: "", key: "", value: "" });
    setShowAddForm(false);
  };

    return (
        <div
            className="control-pane"
            style={{
            width: "100%",
            height: "100vh",
            display: "flex",
            flexDirection: "row",
            overflow: "hidden",
            }}
        >
        {/* Sidebar Variabel */}
        <div
            id="variable_sidebar"
            style={{
            width: "220px",
            padding: "12px",
            borderRight: "1px solid #ddd",
            background: "#fff",
            overflowY: "auto",
            }}
        >
        <h4 style={{ fontSize: 15, marginBottom: 8 }}>Variabel</h4>
        
        {/* Tombol Tambah */}
        {!showAddForm && (
          <button
            onClick={() => setShowAddForm(true)}
            style={{
              width: "100%",
              background: "#1976d2",
              color: "white",
              border: "none",
              borderRadius: "4px",
              padding: "8px",
              marginBottom: "10px",
              cursor: "pointer",
            }}
          >
            ➕ Tambah Variabel
          </button>
        )}

        {/* Form tambah variabel */}
        {showAddForm && (
          <div
            style={{
              border: "1px solid #ddd",
              borderRadius: "6px",
              padding: "8px",
              marginBottom: "10px",
              background: "#fafafa",
            }}
          >
            <div style={{ marginBottom: 6 }}>
              <label>Label</label>
              <input
                type="text"
                value={newVar.label}
                onChange={(e) => setNewVar({ ...newVar, label: e.target.value })}
                style={{ width: "100%", padding: "6px", marginTop: 2 }}
              />
            </div>
            <div style={{ marginBottom: 6 }}>
              <label>Nama (key)</label>
              <input
                type="text"
                value={newVar.key}
                onChange={(e) =>
                  setNewVar({ ...newVar, key: e.target.value.replace(/\s+/g, "_") })
                }
                style={{ width: "100%", padding: "6px", marginTop: 2 }}
              />
            </div>
            <div style={{ marginBottom: 6 }}>
              <label>Nilai Awal</label>
              <input
                type="text"
                value={newVar.value}
                onChange={(e) => setNewVar({ ...newVar, value: e.target.value })}
                style={{ width: "100%", padding: "6px", marginTop: 2 }}
              />
            </div>
            <div style={{ textAlign: "right" }}>
              <button
                onClick={() => setShowAddForm(false)}
                style={{
                  padding: "6px 10px",
                  marginRight: 6,
                  borderRadius: 4,
                  border: "1px solid #ddd",
                  background: "#eee",
                  cursor: "pointer",
                }}
              >
                Batal
              </button>
              <button
                onClick={handleAddVariable}
                style={{
                  padding: "6px 10px",
                  borderRadius: 4,
                  border: "none",
                  background: "#0288d1",
                  color: "white",
                  cursor: "pointer",
                }}
              >
                Simpan
              </button>
            </div>
          </div>
        )}

        {/* List Variabel */}
        {variables.length === 0 && (
          <div style={{ color: "#888", fontSize: 13 }}>Belum ada variabel</div>
        )}

        {variables.map((v) => (
          <div
            key={v.key}
            draggable
            onDragStart={(e) => handleDragStart(e, v.token)}
            title={`Drag atau double-click untuk insert: ${v.token}`}
            onDoubleClick={() => {
              // double click -> insert token at cursor via editor API (jika siap)
              const editorInstance = container.current?.documentEditor;
              if (editorInstance && editorInstance.editor) {
                editorInstance.editor.insertText(v.token);
                editorInstance.selection.characterFormat.highlightColor = "#FFF59D";
                editorInstance.selection.characterFormat.bold = true;
                editorInstance.selection.characterFormat.fontColor = "#BF360C";
              }
            }}
            style={{
              userSelect: "none",
              cursor: "grab",
              padding: "8px 12px",
              marginBottom: "6px",
              border: "1px solid #ccc",
              borderRadius: "6px",
              background: "#fafafa",
              fontSize: "13px",
            }}
          >
            <div style={{ fontWeight: 600 }}>{v.label}</div>
            <div style={{ fontSize: 12, color: "#666" }}>{v.token}</div>
          </div>
        ))}

            <button
                onClick={renderVariableValues}
                style={{
                    marginTop: 12,
                    padding: "8px 12px",
                    width: "100%",
                    border: "none",
                    background: "#0288d1",
                    color: "white",
                    borderRadius: "4px",
                    cursor: "pointer",
                }}
            >
            🔄 Render Nilai Variabel
            </button>

            {/* Input file tersembunyi — dipicu oleh tombol Image di toolbar atas */}
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={handleImageSelected}
            />
      </div>
        
  
        {/* Container utama editor */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            minWidth: 0,
          }}
        >
          {/* Title Bar */}
          <div
            id="documenteditor_titlebar"
            className="e-de-ctn-title"
            style={{ flexShrink: 0 }}
          ></div>
  
          {/* Body Editor */}
          <div
            id="documenteditor_container_body"
            style={{
              flexGrow: 1,
              minHeight: 0,
            }}
          >
            <DocumentEditorContainerComponent
              id="container"
              ref={container}
              serviceUrl={hostUrl}
              enableToolbar={true}
              height="100%"
              created={handleCreated}
              toolbarClick={handleToolbarClick}
            />
          </div>
        </div>

             {/* Popup edit variabel (muncul bila user select token dan selectionChange mendeteksi) */}
      {selectedVar && (
        <div
          style={{
            position: "fixed",
            top: "30%",
            left: "50%",
            transform: "translate(-50%, -30%)",
            background: "white",
            border: "1px solid #ccc",
            padding: "16px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.2)",
            borderRadius: 6,
            zIndex: 9999,
            width: 360,
          }}
        >
          <h4 style={{ margin: 0, marginBottom: 8 }}>{selectedVar.label}</h4>
          <div style={{ marginBottom: 8, color: "#555" }}>{selectedVar.token}</div>
          <input
            type="text"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            style={{ width: "100%", padding: "8px", marginBottom: 12 }}
          />
          <div style={{ textAlign: "right" }}>
            <button
              onClick={() => setSelectedVar(null)}
              style={{
                marginRight: 8,
                padding: "6px 10px",
                borderRadius: 4,
                border: "1px solid #ddd",
                background: "#f5f5f5",
                cursor: "pointer",
              }}
            >
              Batal
            </button>
            <button
              onClick={saveVariableEdit}
              style={{
                padding: "6px 10px",
                borderRadius: 4,
                border: "none",
                background: "#1976d2",
                color: "white",
                cursor: "pointer",
              }}
            >
              Simpan & Render
            </button>
          </div>
        </div>
      )}
    </div>

    );
};

export default TableFormatView;
