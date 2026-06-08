import { convertHtmlTableToSfdt } from "./convertHtmlTableToSfdt";

export function replaceVariablesWithSfdtBlocks(sfdtObj, variables) {
  console.log(sfdtObj)
  sfdtObj.sec.forEach((section) => {
    section.b = section.b.flatMap((block) => {
      if (!block.i) return [block];

      let requiresSplit = false;
      
      variables.forEach((v) => {
        const token = `{{${v.key}}}`;
        block.i.forEach((inline) => {
          if (inline.tlp && inline.tlp.includes(token)) {
            requiresSplit = true;
          }
        });
      });
      
      if (!requiresSplit) return [block];
      
      const newBlocks = [];

      block.i.forEach((inline) => {
        let text = inline.tlp || "";
        
        variables.forEach((v) => {
          const token = `{{${v.key}}}`;

          if (text.includes(token)) {
            // Convert HTML ke blok tabel SFDT
            const tableBlock = convertHtmlTableToSfdt(v.value);

            if (tableBlock) {
              newBlocks.push(tableBlock.tbl);
            }
 
            // hapus token (biasanya jangan render teks token)
            text = text.replace(token, "");
          }
          
        });

        if (text.trim().length > 0) {
          newBlocks.push({
            inlines: [{ text }],
          });
        }
      });

      return newBlocks;
    });

    section.blocks = section.b.flatMap((block) => {
      if (!block.i) return [block];

      let requiresSplit = false;
      
      variables.forEach((v) => {
        const token = `{{${v.key}}}`;
        block.i.forEach((inline) => {
          if (inline.tlp && inline.tlp.includes(token)) {
            requiresSplit = true;
          }
        });
      });
      
      if (!requiresSplit) return [block];
      
      const newBlocks = [];

      block.i.forEach((inline) => {
        let text = inline.tlp || "";
        
        variables.forEach((v) => {
          const token = `{{${v.key}}}`;

          if (text.includes(token)) {
            // Convert HTML ke blok tabel SFDT
            const tableBlock = convertHtmlTableToSfdt(v.value);

            if (tableBlock) {
              newBlocks.push(tableBlock.tbl);
            }
 
            // hapus token (biasanya jangan render teks token)
            text = text.replace(token, "");
          }
          
        });

        if (text.trim().length > 0) {
          newBlocks.push({
            inlines: [{ text }],
          });
        }
      });

      return newBlocks;
    });
  });

  return sfdtObj;
}
