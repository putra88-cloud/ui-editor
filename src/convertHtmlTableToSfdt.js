export function convertHtmlTableToSfdt(htmlString) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlString, "text/html");

  const table = doc.querySelector("table");
  if (!table) return null;

  const rows = [];
  const grid = [];

  const trs = table.querySelectorAll("tr");

  trs.forEach((tr, rowIndex) => {
    const tds = tr.querySelectorAll("td, th");
    const cells = [];

    // → Buat grid hanya satu kali (row pertama)
    if (rowIndex === 0) {
      tds.forEach(() => grid.push(180)); // default width kolom
    }

    tds.forEach((td) => {
      const text = td.textContent.trim();

      cells.push({
        b: [
          {
            i: [
              {
                tlp: text,
                cf: {
                  bold: td.tagName === "TH" ? true : false,
                  fontSize: 12
                }
              }
            ]
          }
        ]
      });
    });

    rows.push({
      c: cells,
      trpr: { h: 1 } // row properties minimal
    });
  });

  return {
    tbl: {
      grid,
      r: rows,
      tableFormat: {
        borders: {
          top: { lineWidth: 1 },
          bottom: { lineWidth: 1 },
          left: { lineWidth: 1 },
          right: { lineWidth: 1 },
          horizontal: { lineWidth: 1 },
          vertical: { lineWidth: 1 }
        },
        cellSpacing: 0,
        leftIndent: 0
      }
    }
  };
}
