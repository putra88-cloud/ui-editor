export function convertHtmlTableToSfdt(htmlString, contentWidth = 468) {

  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlString, "text/html");

  const table = doc.querySelector("table");
  if (!table) return null;

  const trs = [...table.querySelectorAll("tr")];
  if (!trs.length) return null;

  const colCount = Math.max(
    ...trs.map((tr) => tr.querySelectorAll("td, th").length)
  );
  if (!colCount) return null;

  const baseWidth = Math.floor(contentWidth / colCount);
  const widthOf = (ci) =>
    ci === colCount - 1 ? contentWidth - baseWidth * (colCount - 1) : baseWidth;

  const grd = Array.from({ length: colCount }, (_, i) => widthOf(i));

  const rows = trs.map((tr) => {
    const tds = [...tr.querySelectorAll("td, th")];

    const cells = tds.map((td, ci) => {
      const w = widthOf(ci);
      const isHeader = td.tagName === "TH";
      const text = td.textContent.trim();

      return {
        b: [
          {
            i: [
              {
                tlp: text,
                cf: {
                  b: isHeader,
                  bi: false,
                  ff: "Times New Roman",
                  ffa: "Times New Roman",
                  ffnfe: "Times New Roman",
                  fsz: 12,
                },
              },
            ],
            cf: { b: isHeader, fsz: 12 },
            pf: { bdrs: {}, lif: {}, lin: 0, stn: "Normal", ta: 0, fin: 0 },
          },
        ],
        ci,
        tcpr: {
          bdrs: { bt: {}, dd: {}, du: {}, h: {}, lt: {}, rg: {}, tp: {}, v: {} },
          colsp: 1,
          cw: w,
          pw: w,
          pwt: 2,
          rwsp: 1,
          sd: {},
        },
      };
    });

    return {
      c: cells,
      trpr: {
        bdrs: { bt: {}, dd: {}, du: {}, h: {}, lt: {}, rg: {}, tp: {}, v: {} },
        ga: 0,
        gb: 0,
        h: 1,
        ht: 0,
      },
    };
  });

  return {
    tbl: {
      colc: colCount,
      grd,
      r: rows,
      tblpr: {
        auft: 0,
        bdrs: {
          tp: { ls: 0, lw: 0.5 },
          bt: { ls: 0, lw: 0.5 },
          dd: {},
          du: {},
          lt: { ls: 0, lw: 0.5 },
          rg: { ls: 0, lw: 0.5 },
          h: { ls: 0, lw: 0.5 },
          v: { ls: 0, lw: 0.5 },
        },
        lin: 0,
        bm: 0,
        lm: 5.4,
        pwt: 0,
        rm: 5.4,
        sd: {},
        tm: 0,
      },
    },
  };
}