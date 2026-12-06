export interface ErrorPatternMatch {
  title: string;
  message: string;
  suggestion: string;
}

export interface ErrorPattern {
  id: string;
  regex: RegExp;
  format: (match: RegExpMatchArray, line: number | null) => ErrorPatternMatch;
}

function lineHint(line: number | null): string {
  return line ? `แถวบรรทัดที่ ${line}` : 'ในโค้ดของคุณ';
}

export const ERROR_PATTERNS: ErrorPattern[] = [
  {
    id: 'infinite-loop',
    regex: /__CQ_INFINITE_LOOP__/,
    format: (_match, line) => ({
      title: 'สายพาน (Loop) หมุนไม่ยอมหยุด',
      message: `น้องบิตช่วยหยุดสายพาน ${lineHint(line)} ไว้ให้ก่อน เพราะมันวนซ้ำเกิน 10,000 รอบแล้ว 🔄`,
      suggestion: 'ลองเช็กเงื่อนไขใน while หรือ for ว่ามีจุดที่ทำให้หยุดวนได้หรือไม่',
    }),
  },
  {
    id: 'execution-timeout',
    regex: /__CQ_TIMEOUT__/,
    format: () => ({
      title: 'โค้ดใช้เวลารันนานเกิน 3 วินาที',
      message: 'น้องบิตขอพักการรันไว้ชั่วคราวเพื่อให้หน้าเว็บยังลื่นอยู่นะ ⏱️',
      suggestion: 'ลองดูว่ามีลูปที่วนไม่รู้จบ หรือคำสั่งที่รอนานเกินไปไหม',
    }),
  },
  {
    id: 'html-unclosed-tag',
    regex: /__CQ_HTML_UNCLOSED__:([a-z0-9]+)/i,
    format: (match, line) => {
      const tag = match[1] ?? 'tag';
      return {
        title: `ป้าย <${tag}> ยังไม่ปิด`,
        message: `น้องบิตเห็นป้ายเปิด <${tag}> ${lineHint(line)} แต่ยังไม่เจอป้ายปิด </${tag}> เลย 🏷️`,
        suggestion: `ลองเติม </${tag}> (มีเครื่องหมาย /) ปิดท้ายข้อความให้ครบคู่ดูนะ`,
      };
    },
  },
  {
    id: 'html-mismatched-tag',
    regex: /__CQ_HTML_MISMATCH__:([a-z0-9]+):([a-z0-9]+)/i,
    format: (match, line) => {
      const expected = match[1] ?? 'tag';
      const actual = match[2] ?? 'tag';
      return {
        title: `ป้ายเปิด <${expected}> ไม่เข้าคู่กับ </${actual}>`,
        message: `น้องบิตเจอป้ายปิด </${actual}> ${lineHint(line)} แต่ป้ายล่าสุดที่เปิดไว้คือ <${expected}> 🔍`,
        suggestion: `ลองแก้ป้ายปิดให้ตรงชื่อกันเป็น </${expected}> นะ`,
      };
    },
  },
  {
    id: 'html-unexpected-closing-tag',
    regex: /__CQ_HTML_EXTRA_CLOSE__:([a-z0-9]+)/i,
    format: (match, line) => {
      const tag = match[1] ?? 'tag';
      return {
        title: `มีป้ายปิด </${tag}> เกินมา`,
        message: `น้องบิตเจอป้ายปิด </${tag}> ${lineHint(line)} โดยที่ยังไม่ได้เปิด <${tag}> มาก่อน 🧐`,
        suggestion: `ลองเติม <${tag}> ด้านหน้า หรือลบ </${tag}> ที่เกินออกดูนะ`,
      };
    },
  },
  {
    id: 'css-unclosed-brace',
    regex: /__CQ_CSS_UNCLOSED_BRACE__/,
    format: (_match, line) => ({
      title: 'วงเล็บปีกกา CSS ยังไม่ปิด',
      message: `น้องบิตเห็นเครื่องหมาย { ใน CSS ${lineHint(line)} แต่ยังไม่เจอ } ปิดท้าย 🎨`,
      suggestion: 'ลองเติมเครื่องหมาย } ปิดท้ายชุดคำสั่งตกแต่งดูนะ',
    }),
  },
  {
    id: 'css-missing-semicolon',
    regex: /__CQ_CSS_MISSING_SEMICOLON__/,
    format: (_match, line) => ({
      title: 'ลืมเครื่องหมาย ; ปิดท้ายบรรทัด CSS',
      message: `น้องบิตเห็นคำสั่งตกแต่ง ${lineHint(line)} ยังไม่ได้ปิดด้วยเครื่องหมาย ; 🎨`,
      suggestion: 'ลองเติม ; ท้ายค่าคุณสมบัติ CSS เช่น color: purple; เพื่อให้คำสั่งถัดไปทำงานครบนะ',
    }),
  },
  {
    id: 'js-set-null-property',
    regex: /Cannot set propert(?:y|ies) of null(?:\s*\(setting '([^']+)'\))?/i,
    format: (match, line) => {
      const prop = match[1];
      return {
        title: 'หาชิ้นส่วนบนหน้าเว็บไม่เจอ จึงแก้ค่าไม่ได้',
        message: prop
          ? `น้องบิตพยายามเปลี่ยน "${prop}" ${lineHint(line)} แต่หาแท็กนั้นบนหน้าเว็บยังไม่เจอ 🔎`
          : `น้องบิตหาชิ้นส่วนบนหน้าเว็บไม่เจอ ${lineHint(line)} 🔎`,
        suggestion: 'ลองเช็กชื่อ #id หรือ .class ใน querySelector ให้ตรงกับใน index.html เป๊ะ ๆ นะ',
      };
    },
  },
  {
    id: 'js-not-defined',
    regex: /([A-Za-z_$][\w$]*) is not defined/,
    format: (match, line) => {
      const name = match[1] ?? 'ชื่อนี้';
      return {
        title: `ยังไม่รู้จักกล่องชื่อ "${name}"`,
        message: `น้องบิตไม่รู้จัก "${name}" ${lineHint(line)} 🤔 ลืมสร้างกล่อง (ตัวแปร) ก่อนเรียกใช้หรือเปล่า?`,
        suggestion: `ลองประกาศด้วย let ${name} = ... หรือเช็กตัวสะกดและตัวพิมพ์เล็ก-ใหญ่อีกที`,
      };
    },
  },
  {
    id: 'js-unexpected-brace',
    regex: /Unexpected token ['"`]?\}/,
    format: (_match, line) => ({
      title: 'วงเล็บปีกกา } เกินมา',
      message: `ดูเหมือนมีวงเล็บปีกกา } เกินมา 1 ตัว ${lineHint(line)} 🔍`,
      suggestion: 'ลองนับคู่ { เปิด กับ } ปิด ให้มีจำนวนเท่ากันนะ',
    }),
  },
  {
    id: 'js-unexpected-paren',
    regex: /Unexpected token ['"`]?\)/,
    format: (_match, line) => ({
      title: 'วงเล็บ ) เกินมา',
      message: `ดูเหมือนมีวงเล็บ ) เกินมา ${lineHint(line)} 🔍`,
      suggestion: 'ลองนับคู่ ( เปิด กับ ) ปิด ให้ครบคู่พอดีกันนะ',
    }),
  },
  {
    id: 'js-unexpected-eof',
    regex: /Unexpected end of input|Unterminated/i,
    format: (_match, line) => ({
      title: 'โค้ดเหมือนยังพิมพ์ไม่จบคู่',
      message: `น้องบิตอ่านมาจนสุด ${lineHint(line)} แล้วยังเจอวงเล็บหรือเครื่องหมายคำพูดที่รอปิดอยู่ ✍️`,
      suggestion: 'ลองเช็กเครื่องหมาย " ", \' \', ( ), และ { } ว่าปิดครบทุกตัวแล้วหรือยัง',
    }),
  },
  {
    id: 'js-not-a-function',
    regex: /([\w.$]+) is not a function/,
    format: (match, line) => {
      const name = match[1] ?? 'ค่านี้';
      return {
        title: `"${name}" ยังไม่ใช่สูตรอาหาร (Function)`,
        message: `น้องบิตลองเรียก "${name}()" ${lineHint(line)} แต่สิ่งนี้ไม่ใช่ฟังก์ชันที่เรียกใช้งานได้ 🍳`,
        suggestion: 'ลองเช็กชื่อคำสั่ง ตัวพิมพ์เล็ก-ใหญ่ หรือดูว่ามีวงเล็บ () เกินมาไหม',
      };
    },
  },
  {
    id: 'js-read-undefined',
    regex: /Cannot read propert(?:y|ies) of undefined(?:\s*\(reading '([^']+)'\))?/i,
    format: (match, line) => {
      const prop = match[1];
      return {
        title: 'เปิดกล่องที่ยังว่างอยู่ (undefined)',
        message: prop
          ? `น้องบิตพยายามหยิบ "${prop}" จากกล่องที่ยังว่างเปล่า ${lineHint(line)} 📦`
          : `น้องบิตพยายามอ่านข้อมูลจากกล่องที่ยังว่างเปล่า ${lineHint(line)} 📦`,
        suggestion: 'ลองเช็กว่ากล่องตัวแปรมีค่าก่อนใช้งานแล้วหรือยัง',
      };
    },
  },
  {
    id: 'js-read-null',
    regex: /Cannot read propert(?:y|ies) of null(?:\s*\(reading '([^']+)'\))?/i,
    format: (match, line) => {
      const prop = match[1];
      return {
        title: 'หาชิ้นส่วนบนหน้าเว็บยังไม่เจอ (null)',
        message: prop
          ? `น้องบิตหาชิ้นส่วนบนหน้าเว็บไม่เจอ จึงยังอ่าน "${prop}" ${lineHint(line)} ไม่ได้ 🔎`
          : `น้องบิตหาชิ้นส่วนบนหน้าเว็บยังไม่เจอ ${lineHint(line)} 🔎`,
        suggestion: 'ลองเช็กชื่อ tag, #id หรือ .class ใน querySelector ให้ตรงกับ HTML นะ',
      };
    },
  },
  {
    id: 'js-const-assignment',
    regex: /Assignment to constant variable/i,
    format: (_match, line) => ({
      title: 'กล่อง const ล็อกไว้ เปลี่ยนค่าไม่ได้',
      message: `กล่องที่สร้างด้วย const ${lineHint(line)} ถูกล็อกค่าไว้ตั้งแต่แรก 🔒`,
      suggestion: 'ถ้าอยากเปลี่ยนค่าในกล่องนี้ทีหลัง ลองเปลี่ยนจาก const เป็น let ดูนะ',
    }),
  },
  {
    id: 'js-already-declared',
    regex: /Identifier '([^']+)' has already been declared/i,
    format: (match, line) => {
      const name = match[1] ?? 'นี้';
      return {
        title: `ตั้งชื่อกล่อง "${name}" ซ้ำกัน`,
        message: `มีกล่องชื่อ "${name}" อยู่แล้วก่อนถึง ${lineHint(line)} 📦`,
        suggestion: `ถ้าต้องการเปลี่ยนค่าเดิม ให้พิมพ์ ${name} = ... โดยไม่ต้องใส่ let/const ซ้ำ`,
      };
    },
  },
  {
    id: 'js-missing-paren-arg',
    regex: /Missing \) after argument list/i,
    format: (_match, line) => ({
      title: 'ขาดวงเล็บปิด ) หรือเครื่องหมายคั่น',
      message: `น้องบิตเจอบั๊กตัวน้อย 🐛 ${lineHint(line)} เหมือนจะลืมปิดวงเล็บ ) หรือคั่นด้วย ,`,
      suggestion: 'ลองเช็กข้อความในวงเล็บว่าใส่เครื่องหมายคำพูดและลูกน้ำ , ครบหรือยัง',
    }),
  },
  {
    id: 'js-invalid-lhs',
    regex: /Invalid left-hand side in assignment|Assigning to rvalue/i,
    format: (_match, line) => ({
      title: 'ฝั่งซ้ายของเครื่องหมาย = วางไม่ตรงตำแหน่ง',
      message: `ฝั่งซ้ายของ = ${lineHint(line)} ต้องเป็นชื่อกล่องตัวแปรที่รับค่าได้นะ ⚖️`,
      suggestion: 'ถ้าต้องการเปรียบเทียบว่าเท่ากันหรือไม่ ให้ใช้ === (เท่ากับ 3 ตัว) แทน =',
    }),
  },
  {
    id: 'js-unexpected-token-generic',
    regex: /Unexpected token|Unexpected identifier/i,
    format: (_match, line) => ({
      title: 'น้องบิตเจอบั๊กตัวน้อยในไวยากรณ์โค้ด',
      message: `น้องบิตสะดุดเครื่องหมายหรือคำบางตัว ${lineHint(line)} 🐛`,
      suggestion: 'ลองเช็กวงเล็บ เครื่องหมายคำพูด หรือเครื่องหมาย ; รอบ ๆ บรรทัดนั้นดูนะ',
    }),
  },
];
