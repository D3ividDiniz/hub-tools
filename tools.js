// tools.js
// Definição de ferramentas e layouts estilo "Terminal/Raw"

App.registerTools = function() {

        // ==========================================
        // 0. UTILITÁRIOS (Helpers internos)
        // ==========================================

        // Cria um placeholder para ferramentas não implementadas
        const createPlaceholder = (id, name, cat) => {
                if (App.tools && App.tools[id]) return;
                App.register(id, {
                        id,
                        name,
                        category: cat,
                        categoryName: 'Misc',
                        functional: false,
                        render: () => `
                <div class="p-4 text-center border border-dashed border-gray-400 font-mono text-xs">
                    Error 404: Module '${id}' not found or not implemented.<br>
                    <span class="text-gray-400">Check system logs or try again later.</span>
                </div>`
                });
        };

        // Helper para limpar intervalos (timers) ao trocar de ferramenta ou reiniciar
        const clearToolInterval = () => {
                if (window.currentToolInterval) {
                        clearInterval(window.currentToolInterval);
                        window.currentToolInterval = null;
                }
        };

        // ==========================================
        // 1. FERRAMENTAS PRINCIPAIS (Core/Legacy)
        // ==========================================

        App.register('json-formatter', {
                id: 'json-formatter',
                functional: true,
                name: 'JSON Parser',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <fieldset><legend>Input Stream</legend>
                <textarea id="json-input" class="w-full h-40 resize-y" placeholder='{"data": "raw"}'></textarea>
            </fieldset>
            <fieldset><legend>Output Stream</legend>
                <textarea id="json-output" class="w-full h-40 resize-y bg-gray-50 dark:bg-gray-900" readonly></textarea>
            </fieldset>
            <div class="flex gap-2 mt-2">
                <button onclick="App.tools['json-formatter'].process(2)" class="border border-gray-400 px-2 bg-gray-100 hover:bg-white dark:bg-black dark:text-white">[ Format ]</button>
                <button onclick="App.tools['json-formatter'].process(0)" class="border border-gray-400 px-2 bg-gray-100 hover:bg-white dark:bg-black dark:text-white">[ Minify ]</button>
                <button onclick="App.tools['json-formatter'].copy()" class="ml-auto underline text-blue-600 dark:text-[#00FF00]">Copy Result</button>
            </div>
        `,
                process: (space) => {
                        try {
                                const input = document.getElementById('json-input').value;
                                if (!input) return;
                                const obj = JSON.parse(input);
                                document.getElementById('json-output').value = JSON.stringify(obj, null, space);
                        } catch (e) {
                                document.getElementById('json-output').value = "Error: " + e.message;
                        }
                },
                copy: () => App.utils.copyToClipboard(document.getElementById('json-output').value)
        });

        App.register('word-counter', {
                id: 'word-counter',
                functional: true,
                name: 'Word Count',
                category: 'text',
                categoryName: 'Text Utils',
                render: () => `
            <textarea id="wc-input" class="w-full h-32 mb-2" placeholder="stdin..."></textarea>
            <fieldset><legend>Stats</legend>
                <div class="grid grid-cols-4 gap-2 text-center">
                    <div><span id="wc-chars" class="font-bold">0</span><br>chars</div>
                    <div><span id="wc-words" class="font-bold">0</span><br>words</div>
                    <div><span id="wc-lines" class="font-bold">0</span><br>lines</div>
                    <div><span id="wc-no-space" class="font-bold">0</span><br>nospace</div>
                </div>
            </fieldset>
            <button onclick="App.tools['word-counter'].clean()" class="border border-gray-400 px-2 hover:bg-gray-100 dark:hover:bg-gray-800">[ Clear Buffer ]</button>
        `,
                init: () => document.getElementById('wc-input').addEventListener('input', App.tools['word-counter'].calc),
                calc: () => {
                        const text = document.getElementById('wc-input').value;
                        document.getElementById('wc-chars').innerText = text.length;
                        document.getElementById('wc-words').innerText = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
                        document.getElementById('wc-lines').innerText = text.length === 0 ? 0 : text.split(/\r\n|\r|\n/).length;
                        document.getElementById('wc-no-space').innerText = text.replace(/\s/g, '').length;
                },
                clean: () => {
                        document.getElementById('wc-input').value = '';
                        App.tools['word-counter'].calc();
                }
        });

        App.register('pdf-merge', {
                id: 'pdf-merge',
                functional: true,
                name: 'PDF Merge Tool',
                category: 'pdf',
                categoryName: 'PDF Utils',
                render: () => `
            <fieldset><legend>File Selection</legend>
                <input type="file" id="merge-files" multiple accept="application/pdf" class="w-full">
                <p class="mt-1 text-gray-500 text-[10px]">Select multiple files using Ctrl+Click</p>
            </fieldset>
            <button onclick="App.tools['pdf-merge'].run()" class="border border-black dark:border-white px-3 py-1 font-bold hover:bg-gray-200 dark:hover:bg-gray-800 w-full text-left">
                > EXECUTE MERGE
            </button>
            <div id="merge-status" class="mt-2 text-gray-500 italic">Status: Idle</div>`,
                run: async () => {
                        const status = document.getElementById('merge-status');
                        const files = document.getElementById('merge-files').files;
                        if (files.length < 2) return App.ui.toast("Error: Need 2+ files", "error");
                        status.innerText = "Status: Processing...";
                        try {
                                const {
                                        PDFDocument
                                } = PDFLib;
                                const mergedPdf = await PDFDocument.create();
                                for (let file of files) {
                                        const arrayBuffer = await file.arrayBuffer();
                                        const pdf = await PDFDocument.load(arrayBuffer);
                                        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
                                        copiedPages.forEach((page) => mergedPdf.addPage(page));
                                }
                                const pdfBytes = await mergedPdf.save();
                                App.utils.downloadFile(pdfBytes, 'merged.pdf', 'application/pdf');
                                status.innerText = "Status: Done.";
                        } catch (e) {
                                status.innerText = "Status: Failed.";
                                App.ui.toast(e.message, "error");
                        }
                }
        });

        App.register('pdf-split', {
                id: 'pdf-split',
                functional: true,
                name: 'PDF Splitter',
                category: 'pdf',
                categoryName: 'PDF Utils',
                render: () => `
            <fieldset><legend>Source</legend>
                <input type="file" id="split-file" accept="application/pdf" class="w-full mb-2">
                <label>Pages (e.g. 1, 3-5):</label>
                <input type="text" id="split-range" class="w-full border-b border-gray-400 outline-none">
            </fieldset>
            <button onclick="App.tools['pdf-split'].run()" class="border border-black dark:border-white px-3 py-1 font-bold hover:bg-gray-200 w-full text-left">> EXTRACT</button>`,
                run: async () => {
                        const file = document.getElementById('split-file').files[0];
                        const rangeStr = document.getElementById('split-range').value;
                        if (!file || !rangeStr) return App.ui.toast("Input missing", "error");
                        try {
                                const arrayBuffer = await file.arrayBuffer();
                                const {
                                        PDFDocument
                                } = PDFLib;
                                const srcPdf = await PDFDocument.load(arrayBuffer);
                                const newPdf = await PDFDocument.create();
                                const totalPages = srcPdf.getPageCount();
                                let indices = new Set();
                                rangeStr.split(',').forEach(part => {
                                        if (part.includes('-')) {
                                                const [start, end] = part.split('-').map(n => parseInt(n.trim()));
                                                for (let i = start; i <= end; i++) indices.add(i - 1);
                                        } else {
                                                indices.add(parseInt(part.trim()) - 1);
                                        }
                                });
                                const validIndices = [...indices].filter(i => i >= 0 && i < totalPages);
                                if (validIndices.length === 0) throw new Error("Invalid page range");
                                const copiedPages = await newPdf.copyPages(srcPdf, validIndices);
                                copiedPages.forEach(page => newPdf.addPage(page));
                                const pdfBytes = await newPdf.save();
                                App.utils.downloadFile(pdfBytes, `split-${file.name}`, 'application/pdf');
                        } catch (e) {
                                App.ui.toast("Error: " + e.message, "error");
                        }
                }
        });

        App.register('pdf-to-jpg', {
                id: 'pdf-to-jpg',
                functional: true,
                name: 'PDF to JPG',
                category: 'pdf',
                categoryName: 'PDF Utils',
                render: () => `
            <fieldset><legend>Input</legend>
                <input type="file" id="pdf-img-input" accept="application/pdf" class="w-full">
            </fieldset>
            <button onclick="App.tools['pdf-to-jpg'].run()" class="border border-black dark:border-white px-3 py-1 font-bold hover:bg-gray-200 w-full text-left">> CONVERT & ZIP</button>
            <div id="pdf-preview-container" class="mt-2 grid grid-cols-4 gap-1"></div>`,
                run: async () => {
                        const file = document.getElementById('pdf-img-input').files[0];
                        if (!file) return App.ui.toast("No file", "error");
                        const container = document.getElementById('pdf-preview-container');
                        container.innerHTML = 'Wait...';
                        try {
                                const arrayBuffer = await file.arrayBuffer();
                                const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
                                const zip = new JSZip();
                                container.innerHTML = '';
                                for (let i = 1; i <= pdf.numPages; i++) {
                                        const page = await pdf.getPage(i);
                                        const viewport = page.getViewport({
                                                scale: 0.5
                                        });
                                        const canvas = document.createElement('canvas');
                                        const context = canvas.getContext('2d');
                                        canvas.height = viewport.height;
                                        canvas.width = viewport.width;
                                        await page.render({
                                                canvasContext: context,
                                                viewport: viewport
                                        }).promise;
                                        const img = document.createElement('img');
                                        img.src = canvas.toDataURL('image/jpeg');
                                        img.className = 'border border-gray-300';
                                        container.appendChild(img);
                                        const imgData = img.src.split(',')[1];
                                        zip.file(`page-${i}.jpg`, imgData, {
                                                base64: true
                                        });
                                }
                                const content = await zip.generateAsync({
                                        type: "blob"
                                });
                                App.utils.downloadFile(content, "pdf-images.zip", "application/zip");
                        } catch (e) {
                                App.ui.toast("Render fail", "error");
                        }
                }
        });
        App.register('pdf-create', {
                id: 'pdf-create',
                functional: true,
                name: 'PDF Creator',
                category: 'pdf',
                categoryName: 'PDF Utils',
                render: () => `
        <fieldset><legend>Content Input</legend>
            <div class="mb-2">
                <label class="text-xs text-gray-500">Input Type:</label>
                <select id="create-type" class="w-full border-b border-gray-400 outline-none bg-transparent">
                    <option value="text">Plain Text</option>
                    <option value="html">HTML</option>
                    <option value="markdown">Markdown</option>
                </select>
            </div>
            <textarea id="create-content" rows="6" class="w-full border p-1 text-sm font-mono" placeholder="Type here..."></textarea>
        </fieldset>
        <button onclick="App.tools['pdf-create'].run()" class="mt-2 border border-black dark:border-white px-3 py-1 font-bold hover:bg-gray-200 dark:hover:bg-gray-800 w-full text-left">
            > GENERATE PDF
        </button>`,
                run: async () => {
                        const type = document.getElementById('create-type').value;
                        const content = document.getElementById('create-content').value;

                        if (!content.trim()) return App.ui.toast("Content is empty", "error");

                        try {
                                // Verifica se as libs existem
                                if (typeof html2pdf === 'undefined') throw new Error("Library html2pdf not loaded.");
                                if (type === 'markdown' && typeof marked === 'undefined') throw new Error("Library marked not loaded.");

                                let finalHtml = '';

                                // Processamento do conteúdo
                                if (type === 'markdown') {
                                        finalHtml = marked.parse(content);
                                } else if (type === 'html') {
                                        finalHtml = content;
                                } else {
                                        // Plain text: converte quebras de linha em <br> e preserva espaços
                                        finalHtml = `<pre style="white-space: pre-wrap; font-family: sans-serif;">${content}</pre>`;
                                }

                                // Wrapper para estilização básica do PDF
                                const element = document.createElement('div');
                                element.innerHTML = `
                <div style="padding: 20px; font-family: Arial, sans-serif; line-height: 1.5;">
                    ${finalHtml}
                </div>
            `;

                                const opt = {
                                        margin: 10,
                                        filename: 'generated-document.pdf',
                                        image: {
                                                type: 'jpeg',
                                                quality: 0.98
                                        },
                                        html2canvas: {
                                                scale: 2
                                        },
                                        jsPDF: {
                                                unit: 'mm',
                                                format: 'a4',
                                                orientation: 'portrait'
                                        }
                                };

                                // Gera e baixa
                                await html2pdf().set(opt).from(element).save();
                                App.ui.toast("PDF Generated!", "success");

                        } catch (e) {
                                App.ui.toast("Error: " + e.message, "error");
                        }
                }
        });
        App.register('pdf-create', {
                id: 'pdf-create',
                functional: true,
                name: 'PDF Creator',
                category: 'pdf',
                categoryName: 'PDF Utils',
                render: () => `
        <fieldset><legend>Content Input</legend>
            <div class="mb-2">
                <label class="text-xs text-gray-500">Input Type:</label>
                <select id="create-type" class="w-full border-b border-gray-400 outline-none bg-transparent">
                    <option value="text">Plain Text</option>
                    <option value="html">HTML</option>
                    <option value="markdown">Markdown</option>
                </select>
            </div>
            <textarea id="create-content" rows="6" class="w-full border p-1 text-sm font-mono" placeholder="Type here..."></textarea>
        </fieldset>
        <button onclick="App.tools['pdf-create'].run()" class="mt-2 border border-black dark:border-white px-3 py-1 font-bold hover:bg-gray-200 dark:hover:bg-gray-800 w-full text-left">
            > GENERATE PDF
        </button>`,
                run: async () => {
                        const type = document.getElementById('create-type').value;
                        const content = document.getElementById('create-content').value;

                        if (!content.trim()) return App.ui.toast("Content is empty", "error");

                        try {
                                // Verifica se as libs existem
                                if (typeof html2pdf === 'undefined') throw new Error("Library html2pdf not loaded.");
                                if (type === 'markdown' && typeof marked === 'undefined') throw new Error("Library marked not loaded.");

                                let finalHtml = '';

                                // Processamento do conteúdo
                                if (type === 'markdown') {
                                        finalHtml = marked.parse(content);
                                } else if (type === 'html') {
                                        finalHtml = content;
                                } else {
                                        // Plain text: converte quebras de linha em <br> e preserva espaços
                                        finalHtml = `<pre style="white-space: pre-wrap; font-family: sans-serif;">${content}</pre>`;
                                }

                                // Wrapper para estilização básica do PDF
                                const element = document.createElement('div');
                                element.innerHTML = `
                <div style="padding: 20px; font-family: Arial, sans-serif; line-height: 1.5;">
                    ${finalHtml}
                </div>
            `;

                                const opt = {
                                        margin: 10,
                                        filename: 'generated-document.pdf',
                                        image: {
                                                type: 'jpeg',
                                                quality: 0.98
                                        },
                                        html2canvas: {
                                                scale: 2
                                        },
                                        jsPDF: {
                                                unit: 'mm',
                                                format: 'a4',
                                                orientation: 'portrait'
                                        }
                                };

                                // Gera e baixa
                                await html2pdf().set(opt).from(element).save();
                                App.ui.toast("PDF Generated!", "success");

                        } catch (e) {
                                App.ui.toast("Error: " + e.message, "error");
                        }
                }
        });
        App.register('pdf-watermark', {
                id: 'pdf-watermark',
                functional: true,
                name: 'PDF Watermark',
                category: 'pdf',
                categoryName: 'PDF Utils',
                render: () => `
        <fieldset><legend>Settings</legend>
            <input type="file" id="wm-file" accept="application/pdf" class="w-full mb-2">
            <input type="text" id="wm-text" placeholder="Watermark Text (e.g. CONFIDENTIAL)" class="w-full border-b border-gray-400 mb-2 outline-none">
            
            <div class="flex gap-2 text-xs items-center">
                <label>Color:</label>
                <input type="color" id="wm-color" value="#ff0000">
                <label>Opacity:</label>
                <input type="range" id="wm-opacity" min="0.1" max="1" step="0.1" value="0.3">
            </div>
        </fieldset>
        <button onclick="App.tools['pdf-watermark'].run()" class="mt-2 border border-black dark:border-white px-3 py-1 font-bold hover:bg-gray-200 w-full text-left">
            > APPLY WATERMARK
        </button>`,
                run: async () => {
                        const file = document.getElementById('wm-file').files[0];
                        const text = document.getElementById('wm-text').value;
                        const colorHex = document.getElementById('wm-color').value;
                        const opacity = parseFloat(document.getElementById('wm-opacity').value);

                        if (!file || !text) return App.ui.toast("File and text required", "error");

                        try {
                                const {
                                        PDFDocument,
                                        rgb,
                                        degrees,
                                        StandardFonts
                                } = PDFLib;
                                const arrayBuffer = await file.arrayBuffer();
                                const pdfDoc = await PDFDocument.load(arrayBuffer);
                                const helveticaFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

                                // Converter Hex para RGB (0-1) do PDFLib
                                const r = parseInt(colorHex.slice(1, 3), 16) / 255;
                                const g = parseInt(colorHex.slice(3, 5), 16) / 255;
                                const b = parseInt(colorHex.slice(5, 7), 16) / 255;

                                const pages = pdfDoc.getPages();

                                pages.forEach(page => {
                                        const {
                                                width,
                                                height
                                        } = page.getSize();
                                        const fontSize = 50;
                                        const textWidth = helveticaFont.widthOfTextAtSize(text, fontSize);
                                        const textHeight = helveticaFont.heightAtSize(fontSize);

                                        page.drawText(text, {
                                                x: (width / 2) - (textWidth / 2) * Math.cos(45 * (Math.PI / 180)), // Ajuste simples para centralizar
                                                y: (height / 2),
                                                size: fontSize,
                                                font: helveticaFont,
                                                color: rgb(r, g, b),
                                                opacity: opacity,
                                                rotate: degrees(45),
                                        });
                                });

                                const pdfBytes = await pdfDoc.save();
                                App.utils.downloadFile(pdfBytes, `watermarked-${file.name}`, 'application/pdf');
                                App.ui.toast("Watermark added!", "success");

                        } catch (e) {
                                App.ui.toast("Error: " + e.message, "error");
                        }
                }
        });
        App.register('pass-gen', {
                id: 'pass-gen',
                functional: true,
                name: 'Password Gen',
                category: 'security',
                categoryName: 'Security',
                render: () => `
            <div class="bg-[#eee] dark:bg-[#111] p-2 mb-2 font-mono text-center select-all border border-gray-400" id="pass-display">---</div>
            <fieldset><legend>Config</legend>
                <div class="flex gap-4">
                    <label><input type="checkbox" id="chk-upper" checked> A-Z</label>
                    <label><input type="checkbox" id="chk-lower" checked> a-z</label>
                    <label><input type="checkbox" id="chk-num" checked> 0-9</label>
                    <label><input type="checkbox" id="chk-sym" checked> #$!</label>
                </div>
                <div class="mt-2">
                    Length: <input type="number" id="pass-len" value="16" min="4" max="64" class="w-12">
                </div>
            </fieldset>
            <button onclick="App.tools['pass-gen'].gen()" class="border border-black dark:border-white px-3 py-1 w-full text-left">> GENERATE</button>
        `,
                gen: () => {
                        const len = document.getElementById('pass-len').value;
                        const u = "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
                                l = "abcdefghijklmnopqrstuvwxyz",
                                n = "0123456789",
                                s = "!@#$%^&*()";
                        let chars = "";
                        if (document.getElementById('chk-upper').checked) chars += u;
                        if (document.getElementById('chk-lower').checked) chars += l;
                        if (document.getElementById('chk-num').checked) chars += n;
                        if (document.getElementById('chk-sym').checked) chars += s;
                        if (!chars) return;
                        let pass = "";
                        for (let i = 0; i < len; i++) pass += chars.charAt(Math.floor(Math.random() * chars.length));
                        document.getElementById('pass-display').innerText = pass;
                }
        });

        App.register('color-picker', {
                id: 'color-picker',
                functional: true,
                name: 'Color Picker',
                category: 'color',
                categoryName: 'Design',
                render: () => `
            <div class="flex gap-4">
                <input type="color" id="cp-input" value="#0000ff" class="w-16 h-16 p-0 border border-black">
                <div class="flex-1 space-y-1">
                    <div class="flex"><span class="w-10">HEX:</span> <input readonly id="cp-hex" class="flex-1"></div>
                    <div class="flex"><span class="w-10">RGB:</span> <input readonly id="cp-rgb" class="flex-1"></div>
                </div>
            </div>
        `,
                init: () => {
                        const i = document.getElementById('cp-input');
                        const update = () => {
                                const hex = i.value.toUpperCase();
                                document.getElementById('cp-hex').value = hex;
                                const r = parseInt(hex.slice(1, 3), 16),
                                        g = parseInt(hex.slice(3, 5), 16),
                                        b = parseInt(hex.slice(5, 7), 16);
                                document.getElementById('cp-rgb').value = `${r},${g},${b}`;
                        };
                        i.addEventListener('input', update);
                        update();
                }
        });

        App.register('base64', {
                id: 'base64',
                functional: true,
                name: 'Base64 Tool',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <textarea id="b64-in" class="w-full h-24 mb-1" placeholder="Plain text"></textarea>
            <div class="flex gap-2 mb-1">
                <button onclick="App.tools['base64'].encode()" class="border border-gray-400 px-2 flex-1">[ Encode ]</button>
                <button onclick="App.tools['base64'].decode()" class="border border-gray-400 px-2 flex-1">[ Decode ]</button>
            </div>
            <textarea id="b64-out" class="w-full h-24 bg-gray-50 dark:bg-gray-900" readonly placeholder="Result"></textarea>
        `,
                encode: () => {
                        try {
                                document.getElementById('b64-out').value = btoa(document.getElementById('b64-in').value);
                        } catch (e) {
                                App.ui.toast('Error', 'error');
                        }
                },
                decode: () => {
                        try {
                                document.getElementById('b64-in').value = atob(document.getElementById('b64-out').value);
                        } catch (e) {
                                App.ui.toast('Error', 'error');
                        }
                }
        });

        // ==========================================
        // 2. SYSTEM & NETWORK UTILITIES
        // ==========================================

        App.register('chmod-calc', {
                id: 'chmod-calc',
                functional: true,
                name: 'Chmod Calculator',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <div class="grid grid-cols-3 gap-4 mb-4">
                <div><h4 class="font-bold">Owner</h4><label class="block"><input type="checkbox" id="chmod-or"> Read (4)</label><label class="block"><input type="checkbox" id="chmod-ow"> Write (2)</label><label class="block"><input type="checkbox" id="chmod-ox"> Execute (1)</label></div>
                <div><h4 class="font-bold">Group</h4><label class="block"><input type="checkbox" id="chmod-gr"> Read (4)</label><label class="block"><input type="checkbox" id="chmod-gw"> Write (2)</label><label class="block"><input type="checkbox" id="chmod-gx"> Execute (1)</label></div>
                <div><h4 class="font-bold">Public</h4><label class="block"><input type="checkbox" id="chmod-pr"> Read (4)</label><label class="block"><input type="checkbox" id="chmod-pw"> Write (2)</label><label class="block"><input type="checkbox" id="chmod-px"> Execute (1)</label></div>
            </div>
            <button onclick="App.tools['chmod-calc'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Calculate</button>
            <div id="chmod-calc-out" class="mt-4 p-2 bg-gray-100 rounded text-xl font-mono text-center">000</div>
        `,
                action: () => {
                        const c = (r, w, x) => (document.getElementById(r).checked ? 4 : 0) + (document.getElementById(w).checked ? 2 : 0) + (document.getElementById(x).checked ? 1 : 0);
                        const res = `${c('chmod-or','chmod-ow','chmod-ox')}${c('chmod-gr','chmod-gw','chmod-gx')}${c('chmod-pr','chmod-pw','chmod-px')}`;
                        document.getElementById('chmod-calc-out').innerText = `chmod ${res}`;
                }
        });

        App.register('cidr-calc', {
                id: 'cidr-calc',
                functional: true,
                name: 'IP Subnet Calc',
                category: 'network',
                categoryName: 'Network',
                render: () => `
            <div class="space-y-2">
                <input id="cidr-ip" class="w-full p-2 border rounded" placeholder="IP Address (e.g. 192.168.1.1)">
                <input id="cidr-mask" type="number" class="w-full p-2 border rounded" placeholder="CIDR (e.g. 24)" min="0" max="32">
                <button onclick="App.tools['cidr-calc'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Calculate</button>
                <div id="cidr-calc-out" class="p-2 bg-gray-100 rounded whitespace-pre-wrap font-mono text-sm"></div>
            </div>
        `,
                action: () => {
                        try {
                                const ip = document.getElementById('cidr-ip').value;
                                const mask = parseInt(document.getElementById('cidr-mask').value);
                                if (!ip || isNaN(mask)) throw new Error("Invalid Input");
                                const hosts = Math.pow(2, 32 - mask) - 2;
                                document.getElementById('cidr-calc-out').innerText = `Mask: /${mask}\nTotal Hosts: ${hosts > 0 ? hosts : 0}\nWildcard: 0.0.0.${Math.pow(2, 32-mask)-1}`;
                        } catch (e) {
                                App.ui.toast(e.message);
                        }
                }
        });

        App.register('unix-time', {
                id: 'unix-time',
                functional: true,
                name: 'Unix Timestamp',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <div class="space-y-2">
                <div class="flex gap-2">
                    <input id="unix-in" class="w-full p-2 border rounded" placeholder="Timestamp or Date String">
                    <button onclick="App.tools['unix-time'].now()" class="bg-gray-200 px-3 rounded">Now</button>
                </div>
                <button onclick="App.tools['unix-time'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Convert</button>
                <div id="unix-out" class="p-2 bg-gray-100 rounded"></div>
            </div>
        `,
                now: () => document.getElementById('unix-in').value = Math.floor(Date.now() / 1000),
                action: () => {
                        try {
                                const val = document.getElementById('unix-in').value;
                                let date;
                                if (/^\d+$/.test(val)) date = new Date(parseInt(val) * 1000);
                                else date = new Date(val);
                                if (isNaN(date.getTime())) throw new Error("Invalid Date");
                                document.getElementById('unix-out').innerHTML = `<strong>Local:</strong> ${date.toString()}<br><strong>ISO:</strong> ${date.toISOString()}<br><strong>Seconds:</strong> ${Math.floor(date.getTime()/1000)}`;
                        } catch (e) {
                                App.ui.toast('Invalid format');
                        }
                }
        });

        App.register('user-agent', {
                id: 'user-agent',
                functional: true,
                name: 'User Agent Parser',
                category: 'sys',
                categoryName: 'System',
                render: () => `
            <div class="space-y-2">
                <textarea id="ua-in" class="w-full p-2 border rounded" rows="3">${navigator.userAgent}</textarea>
                <button onclick="App.tools['user-agent'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Parse</button>
                <div id="ua-out" class="p-2 bg-gray-100 rounded"></div>
            </div>
        `,
                action: () => {
                        const ua = document.getElementById('ua-in').value;
                        const os = ua.match(/\(([^)]+)\)/)?.[1] || 'Unknown';
                        const browser = ua.match(/(Chrome|Safari|Firefox|Edge|OPR)\/[\d.]+/)?.[0] || 'Unknown';
                        document.getElementById('ua-out').innerHTML = `<strong>OS System:</strong> ${os}<br><strong>Browser:</strong> ${browser}`;
                }
        });

        App.register('mac-lookup', {
                id: 'mac-lookup',
                functional: true,
                name: 'MAC Address Format',
                category: 'network',
                categoryName: 'Network',
                render: () => `
            <div class="space-y-2">
                <input id="mac-in" class="w-full p-2 border rounded" placeholder="MM:AA:CC:DD:EE:FF">
                <button onclick="App.tools['mac-lookup'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Normalize</button>
                <div id="mac-out" class="p-2 bg-gray-100 rounded font-mono"></div>
            </div>
        `,
                action: () => {
                        const clean = document.getElementById('mac-in').value.replace(/[^a-fA-F0-9]/g, '').toUpperCase();
                        if (clean.length !== 12) return App.ui.toast('Invalid MAC length');
                        const colon = clean.match(/.{1,2}/g).join(':');
                        const dash = clean.match(/.{1,2}/g).join('-');
                        const dot = clean.match(/.{1,4}/g).join('.');
                        document.getElementById('mac-out').innerHTML = `Cisco: ${dot}<br>Windows: ${dash}<br>Linux: ${colon}`;
                }
        });

        App.register('ipv4-valid', {
                id: 'ipv4-valid',
                functional: true,
                name: 'IPv4 Validator',
                category: 'network',
                categoryName: 'Network',
                render: () => `
            <div class="space-y-2">
                <input id="ipv4-in" class="w-full p-2 border rounded" placeholder="192.168.0.1">
                <button onclick="App.tools['ipv4-valid'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Validate</button>
                <div id="ipv4-out" class="p-2 bg-gray-100 rounded font-bold"></div>
            </div>
        `,
                action: () => {
                        const ip = document.getElementById('ipv4-in').value;
                        const isValid = /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/.test(ip);
                        const out = document.getElementById('ipv4-out');
                        out.innerText = isValid ? "Valid IPv4" : "Invalid IPv4";
                        out.className = `p-2 rounded font-bold ${isValid ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`;
                }
        });

        App.register('http-status', {
                id: 'http-status',
                functional: true,
                name: 'HTTP Status Codes',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <div class="space-y-2">
                <input id="http-in" class="w-full p-2 border rounded" placeholder="e.g. 404, 500, 201">
                <button onclick="App.tools['http-status'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Lookup</button>
                <div id="http-out" class="p-2 bg-gray-100 rounded"></div>
            </div>
        `,
                action: () => {
                        const codes = {
                                200: 'OK',
                                201: 'Created',
                                204: 'No Content',
                                301: 'Moved Permanently',
                                302: 'Found',
                                400: 'Bad Request',
                                401: 'Unauthorized',
                                403: 'Forbidden',
                                404: 'Not Found',
                                405: 'Method Not Allowed',
                                500: 'Internal Server Error',
                                502: 'Bad Gateway',
                                503: 'Service Unavailable'
                        };
                        const code = document.getElementById('http-in').value;
                        document.getElementById('http-out').innerText = codes[code] ? `${code}: ${codes[code]}` : "Unknown/Common code not found in mini-db.";
                }
        });

        // ==========================================
        // 3. WEB GENERATORS & PARSERS
        // ==========================================

        App.register('meta-gen', {
                id: 'meta-gen',
                functional: true,
                name: 'Meta Tag Generator',
                category: 'web',
                categoryName: 'Web Gen',
                render: () => `
            <div class="space-y-2">
                <input id="meta-title" class="w-full p-2 border rounded" placeholder="Page Title">
                <input id="meta-desc" class="w-full p-2 border rounded" placeholder="Description">
                <input id="meta-auth" class="w-full p-2 border rounded" placeholder="Author">
                <button onclick="App.tools['meta-gen'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Generate</button>
                <textarea id="meta-out" class="w-full p-2 bg-gray-100 rounded font-mono text-xs" rows="4"></textarea>
            </div>
        `,
                action: () => {
                        const t = document.getElementById('meta-title').value;
                        const d = document.getElementById('meta-desc').value;
                        const a = document.getElementById('meta-auth').value;
                        document.getElementById('meta-out').value = `<title>${t}</title>\n<meta name="description" content="${d}">\n<meta name="author" content="${a}">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">`;
                }
        });

        App.register('robots-gen', {
                id: 'robots-gen',
                functional: true,
                name: 'Robots.txt Gen',
                category: 'web',
                categoryName: 'Web Gen',
                render: () => `
            <div class="space-y-2">
                <select id="rob-agent" class="w-full p-2 border rounded"><option value="*">All (*)</option><option value="Googlebot">Googlebot</option></select>
                <input id="rob-disallow" class="w-full p-2 border rounded" placeholder="Disallow Path (e.g. /admin/)">
                <button onclick="App.tools['robots-gen'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Generate</button>
                <div id="rob-out" class="p-2 bg-gray-100 rounded font-mono whitespace-pre"></div>
            </div>
        `,
                action: () => {
                        const a = document.getElementById('rob-agent').value;
                        const d = document.getElementById('rob-disallow').value;
                        document.getElementById('rob-out').innerText = `User-agent: ${a}\nDisallow: ${d}`;
                }
        });

        App.register('htaccess-gen', {
                id: 'htaccess-gen',
                functional: true,
                name: '.htaccess Gen',
                category: 'web',
                categoryName: 'Web Gen',
                render: () => `
            <div class="space-y-2">
                <label class="flex items-center gap-2"><input type="checkbox" id="ht-ssl"> Force HTTPS</label>
                <label class="flex items-center gap-2"><input type="checkbox" id="ht-www"> Force WWW</label>
                <button onclick="App.tools['htaccess-gen'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Generate</button>
                <textarea id="ht-out" class="w-full p-2 bg-gray-100 rounded font-mono text-xs" rows="5"></textarea>
            </div>
        `,
                action: () => {
                        let out = "RewriteEngine On\n";
                        if (document.getElementById('ht-ssl').checked) out += "RewriteCond %{HTTPS} off\nRewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]\n";
                        if (document.getElementById('ht-www').checked) out += "RewriteCond %{HTTP_HOST} !^www\\.\nRewriteRule ^(.*)$ https://www.%{HTTP_HOST}/$1 [R=301,L]\n";
                        document.getElementById('ht-out').value = out;
                }
        });

        App.register('mailto-gen', {
                id: 'mailto-gen',
                functional: true,
                name: 'Mailto Link Gen',
                category: 'web',
                categoryName: 'Web Gen',
                render: () => `
            <div class="space-y-2">
                <input id="mail-to" class="w-full p-2 border rounded" placeholder="Recipient Email">
                <input id="mail-sub" class="w-full p-2 border rounded" placeholder="Subject">
                <button onclick="App.tools['mailto-gen'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Create Link</button>
                <div id="mail-out" class="p-2 bg-gray-100 rounded break-all font-mono text-sm"></div>
            </div>
        `,
                action: () => {
                        const t = document.getElementById('mail-to').value;
                        const s = encodeURIComponent(document.getElementById('mail-sub').value);
                        document.getElementById('mail-out').innerText = `<a href="mailto:${t}?subject=${s}">Email Me</a>`;
                }
        });

        App.register('open-graph', {
                id: 'open-graph',
                functional: true,
                name: 'Open Graph Tags',
                category: 'web',
                categoryName: 'Web Gen',
                render: () => `
            <div class="space-y-2">
                <input id="og-title" class="w-full p-2 border rounded" placeholder="OG Title">
                <input id="og-img" class="w-full p-2 border rounded" placeholder="Image URL">
                <button onclick="App.tools['open-graph'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Generate</button>
                <textarea id="og-out" class="w-full p-2 bg-gray-100 rounded font-mono text-xs" rows="4"></textarea>
            </div>
        `,
                action: () => {
                        const t = document.getElementById('og-title').value;
                        const i = document.getElementById('og-img').value;
                        document.getElementById('og-out').value = `<meta property="og:title" content="${t}" />\n<meta property="og:image" content="${i}" />\n<meta property="og:type" content="website" />`;
                }
        });

        App.register('twitter-card', {
                id: 'twitter-card',
                functional: true,
                name: 'Twitter Card Gen',
                category: 'web',
                categoryName: 'Web Gen',
                render: () => `
            <div class="space-y-2">
                <input id="tw-site" class="w-full p-2 border rounded" placeholder="@username">
                <input id="tw-title" class="w-full p-2 border rounded" placeholder="Title">
                <button onclick="App.tools['twitter-card'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Generate</button>
                <textarea id="tw-out" class="w-full p-2 bg-gray-100 rounded font-mono text-xs" rows="4"></textarea>
            </div>
        `,
                action: () => {
                        const s = document.getElementById('tw-site').value;
                        const t = document.getElementById('tw-title').value;
                        document.getElementById('tw-out').value = `<meta name="twitter:card" content="summary" />\n<meta name="twitter:site" content="${s}" />\n<meta name="twitter:title" content="${t}" />`;
                }
        });

        App.register('manifest-gen', {
                id: 'manifest-gen',
                functional: true,
                name: 'Manifest.json Gen',
                category: 'web',
                categoryName: 'Web Gen',
                render: () => `
            <div class="space-y-2">
                <input id="man-name" class="w-full p-2 border rounded" placeholder="App Name">
                <input id="man-color" type="color" class="w-full h-10 border rounded">
                <button onclick="App.tools['manifest-gen'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Generate JSON</button>
                <textarea id="man-out" class="w-full p-2 bg-gray-100 rounded font-mono text-xs" rows="5"></textarea>
            </div>
        `,
                action: () => {
                        const n = document.getElementById('man-name').value;
                        const c = document.getElementById('man-color').value;
                        const obj = {
                                name: n,
                                short_name: n,
                                start_url: "/",
                                display: "standalone",
                                theme_color: c,
                                background_color: "#ffffff",
                                icons: []
                        };
                        document.getElementById('man-out').value = JSON.stringify(obj, null, 2);
                }
        });

        App.register('sitemap-val', {
                id: 'sitemap-val',
                functional: true,
                name: 'Sitemap Validator',
                category: 'web',
                categoryName: 'Web Gen',
                render: () => `
            <div class="space-y-2">
                <textarea id="sm-in" class="w-full p-2 border rounded" rows="3" placeholder="Paste XML Sitemap content..."></textarea>
                <button onclick="App.tools['sitemap-val'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Validate (Syntax)</button>
                <div id="sm-out" class="p-2 bg-gray-100 rounded text-sm"></div>
            </div>
        `,
                action: () => {
                        try {
                                const parser = new DOMParser();
                                const doc = parser.parseFromString(document.getElementById('sm-in').value, "application/xml");
                                if (doc.getElementsByTagName("parsererror").length > 0) throw new Error("Invalid XML");
                                const urls = doc.getElementsByTagName('url');
                                document.getElementById('sm-out').innerText = `Valid XML. Found ${urls.length} URLs.`;
                        } catch (e) {
                                App.ui.toast(e.message);
                        }
                }
        });

        // ==========================================
        // 4. CSS & DESIGN TOOLS
        // ==========================================

        App.register('triangle-gen', {
                id: 'triangle-gen',
                functional: true,
                name: 'CSS Triangle',
                category: 'css',
                categoryName: 'CSS',
                render: () => `
            <div class="space-y-2">
                <select id="tri-dir" class="w-full p-2 border rounded"><option value="top">Top</option><option value="bottom">Bottom</option><option value="left">Left</option><option value="right">Right</option></select>
                <input id="tri-color" type="color" class="w-full h-10">
                <button onclick="App.tools['triangle-gen'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Generate</button>
                <div id="tri-prev" class="w-0 h-0 my-2"></div>
                <textarea id="tri-out" class="w-full p-2 bg-gray-100 rounded font-mono text-xs"></textarea>
            </div>
        `,
                action: () => {
                        const d = document.getElementById('tri-dir').value;
                        const c = document.getElementById('tri-color').value;
                        const css = `width: 0; height: 0; border-style: solid; border-width: ${d==='bottom'?'20px 10px 0 10px':d==='top'?'0 10px 20px 10px':d==='left'?'10px 20px 10px 0':'10px 0 10px 20px'}; border-color: ${d==='bottom'?c: 'transparent'} ${d==='left'?c:'transparent'} ${d==='top'?c:'transparent'} ${d==='right'?c:'transparent'};`;
                        document.getElementById('tri-prev').style = css;
                        document.getElementById('tri-out').value = css;
                }
        });

        App.register('cursor-view', {
                id: 'cursor-view',
                functional: true,
                name: 'Cursor Viewer',
                category: 'css',
                categoryName: 'CSS',
                render: () => `
            <div class="grid grid-cols-3 gap-2 text-center text-xs">
                <div class="p-2 bg-gray-200 cursor-pointer" title="pointer">pointer</div>
                <div class="p-2 bg-gray-200 cursor-move" title="move">move</div>
                <div class="p-2 bg-gray-200 cursor-not-allowed" title="not-allowed">not-allowed</div>
                <div class="p-2 bg-gray-200 cursor-wait" title="wait">wait</div>
                <div class="p-2 bg-gray-200 cursor-crosshair" title="crosshair">crosshair</div>
                <div class="p-2 bg-gray-200 cursor-text" title="text">text</div>
            </div>
            <p class="text-xs text-gray-500 mt-2">Hover to test.</p>
        `,
                action: () => {}
        });

        App.register('border-radius', {
                id: 'border-radius',
                functional: true,
                name: 'Border Radius Prev',
                category: 'css',
                categoryName: 'CSS',
                render: () => `
            <div class="space-y-2">
                <div class="flex gap-2"><input id="br-tl" type="range" max="100" value="0" oninput="App.tools['border-radius'].action()"><input id="br-tr" type="range" max="100" value="0" oninput="App.tools['border-radius'].action()"></div>
                <div id="br-box" class="w-full h-24 bg-blue-500 transition-all"></div>
                <div class="flex gap-2"><input id="br-bl" type="range" max="100" value="0" oninput="App.tools['border-radius'].action()"><input id="br-br" type="range" max="100" value="0" oninput="App.tools['border-radius'].action()"></div>
                <div id="br-out" class="font-mono text-xs mt-2"></div>
            </div>
        `,
                action: () => {
                        const tl = document.getElementById('br-tl').value;
                        const tr = document.getElementById('br-tr').value;
                        const bl = document.getElementById('br-bl').value;
                        const br = document.getElementById('br-br').value;
                        const val = `${tl}% ${tr}% ${br}% ${bl}%`;
                        document.getElementById('br-box').style.borderRadius = val;
                        document.getElementById('br-out').innerText = `border-radius: ${val};`;
                }
        });

        App.register('flex-play', {
                id: 'flex-play',
                functional: true,
                name: 'Flex Playground',
                category: 'css',
                categoryName: 'CSS',
                render: () => `
            <div class="space-y-2">
                <select id="fp-jc" onchange="App.tools['flex-play'].action()" class="w-full border"><option value="flex-start">Start</option><option value="center">Center</option><option value="space-between">Space Between</option></select>
                <select id="fp-ai" onchange="App.tools['flex-play'].action()" class="w-full border"><option value="stretch">Stretch</option><option value="center">Center</option><option value="flex-end">End</option></select>
                <div id="fp-box" class="flex h-24 bg-gray-200 gap-2 p-2"><div class="w-8 bg-red-400">1</div><div class="w-8 bg-green-400">2</div><div class="w-8 bg-blue-400">3</div></div>
            </div>
        `,
                action: () => {
                        const box = document.getElementById('fp-box');
                        box.style.justifyContent = document.getElementById('fp-jc').value;
                        box.style.alignItems = document.getElementById('fp-ai').value;
                }
        });

        App.register('glass-gen', {
                id: 'glass-gen',
                functional: true,
                name: 'Glassmorphism',
                category: 'css',
                categoryName: 'CSS',
                render: () => `
            <div class="relative h-32 bg-gradient-to-r from-pink-500 to-yellow-500 flex items-center justify-center">
                <div id="gl-box" class="p-4 text-white">Glass</div>
            </div>
            <input type="range" id="gl-op" min="0" max="1" step="0.1" value="0.2" class="w-full" oninput="App.tools['glass-gen'].action()">
            <code id="gl-out" class="block text-xs bg-gray-100 p-2 mt-2"></code>
        `,
                action: () => {
                        const op = document.getElementById('gl-op').value;
                        const css = `background: rgba(255,255,255,${op}); backdrop-filter: blur(5px); border: 1px solid rgba(255,255,255,0.3);`;
                        document.getElementById('gl-box').style = css;
                        document.getElementById('gl-out').innerText = css;
                }
        });

        App.register('text-shadow', {
                id: 'text-shadow',
                functional: true,
                name: 'Text Shadow Gen',
                category: 'css',
                categoryName: 'CSS',
                render: () => `
            <div class="space-y-2">
                <div class="grid grid-cols-2 gap-2">
                    <input id="ts-x" type="number" value="2" class="border p-1" placeholder="X">
                    <input id="ts-y" type="number" value="2" class="border p-1" placeholder="Y">
                    <input id="ts-b" type="number" value="4" class="border p-1" placeholder="Blur">
                    <input id="ts-c" type="color" value="#000000" class="h-8">
                </div>
                <button onclick="App.tools['text-shadow'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Apply</button>
                <h2 id="ts-prev" class="text-2xl font-bold text-center">Preview Text</h2>
                <div id="ts-out" class="font-mono text-xs bg-gray-100 p-2"></div>
            </div>
        `,
                action: () => {
                        const x = document.getElementById('ts-x').value + 'px';
                        const y = document.getElementById('ts-y').value + 'px';
                        const b = document.getElementById('ts-b').value + 'px';
                        const c = document.getElementById('ts-c').value;
                        const s = `${x} ${y} ${b} ${c}`;
                        document.getElementById('ts-prev').style.textShadow = s;
                        document.getElementById('ts-out').innerText = `text-shadow: ${s};`;
                }
        });

        App.register('grid-gen', {
                id: 'grid-gen',
                functional: true,
                name: 'CSS Grid Mini',
                category: 'css',
                categoryName: 'CSS',
                render: () => `
            <div class="space-y-2">
                <input id="gr-col" type="number" value="3" min="1" max="6" class="border p-1 w-full" placeholder="Cols">
                <button onclick="App.tools['grid-gen'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Update</button>
                <div id="gr-box" class="grid gap-2 bg-gray-200 p-2 h-24 overflow-hidden"></div>
                <code id="gr-out" class="block text-xs bg-gray-100 p-1"></code>
            </div>
        `,
                action: () => {
                        const c = document.getElementById('gr-col').value;
                        const box = document.getElementById('gr-box');
                        box.style.gridTemplateColumns = `repeat(${c}, 1fr)`;
                        box.innerHTML = Array(parseInt(c) * 2).fill('<div class="bg-blue-300 h-8"></div>').join('');
                        document.getElementById('gr-out').innerText = `display: grid; grid-template-columns: repeat(${c}, 1fr);`;
                }
        });

        App.register('hex-rgba', {
                id: 'hex-rgba',
                functional: true,
                name: 'Hex to RGBA',
                category: 'css',
                categoryName: 'CSS',
                render: () => `
            <div class="space-y-2">
                <input id="hex-in" class="w-full p-2 border rounded" placeholder="#FF0000">
                <input id="hex-op" type="number" step="0.1" max="1" min="0" value="1" class="w-full p-2 border rounded" placeholder="Opacity (0-1)">
                <button onclick="App.tools['hex-rgba'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Convert</button>
                <div id="hex-out" class="p-2 bg-gray-100 rounded"></div>
            </div>
        `,
                action: () => {
                        let hex = document.getElementById('hex-in').value.replace('#', '');
                        if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
                        const r = parseInt(hex.substring(0, 2), 16);
                        const g = parseInt(hex.substring(2, 4), 16);
                        const b = parseInt(hex.substring(4, 6), 16);
                        const a = document.getElementById('hex-op').value;
                        document.getElementById('hex-out').innerText = `rgba(${r}, ${g}, ${b}, ${a})`;
                }
        });

        App.register('clip-path', {
                id: 'clip-path',
                functional: true,
                name: 'Clip Path Maker',
                category: 'css',
                categoryName: 'CSS',
                render: () => `
            <div class="space-y-2">
                <select id="cp-shape" onchange="App.tools['clip-path'].action()" class="w-full border rounded"><option value="circle(50% at 50% 50%)">Circle</option><option value="polygon(50% 0%, 0% 100%, 100% 100%)">Triangle</option><option value="polygon(20% 0%, 80% 0%, 100% 100%, 0% 100%)">Trapezoid</option></select>
                <div id="cp-box" class="w-24 h-24 bg-purple-600 mx-auto transition-all"></div>
                <div id="cp-out" class="text-xs font-mono bg-gray-100 p-2"></div>
            </div>
        `,
                action: () => {
                        const s = document.getElementById('cp-shape').value;
                        document.getElementById('cp-box').style.clipPath = s;
                        document.getElementById('cp-out').innerText = `clip-path: ${s};`;
                }
        });

        App.register('css-filter', {
                id: 'css-filter',
                functional: true,
                name: 'CSS Filter',
                category: 'css',
                categoryName: 'CSS',
                render: () => `
            <div class="space-y-2">
                <label>Blur <input type="range" id="cf-blur" max="10" value="0" oninput="App.tools['css-filter'].action()"></label>
                <label>Gray <input type="range" id="cf-gray" max="100" value="0" oninput="App.tools['css-filter'].action()"></label>
                <div id="cf-box" class="w-full h-16 bg-gradient-to-r from-blue-400 to-green-400 text-white flex items-center justify-center font-bold">Preview</div>
                <div id="cf-out" class="text-xs font-mono bg-gray-100 p-2"></div>
            </div>
        `,
                action: () => {
                        const b = document.getElementById('cf-blur').value;
                        const g = document.getElementById('cf-gray').value;
                        const s = `blur(${b}px) grayscale(${g}%)`;
                        document.getElementById('cf-box').style.filter = s;
                        document.getElementById('cf-out').innerText = `filter: ${s};`;
                }
        });

        // ==========================================
        // 5. DEVELOPER TOOLS & PARSERS
        // ==========================================

        App.register('jwt-decode', {
                id: 'jwt-decode',
                functional: true,
                name: 'JWT Decoder',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <div class="space-y-2">
                <textarea id="jwt-in" class="w-full p-2 border rounded" rows="3" placeholder="Paste JWT..."></textarea>
                <button onclick="App.tools['jwt-decode'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Decode</button>
                <pre id="jwt-out" class="p-2 bg-gray-100 rounded text-xs overflow-auto"></pre>
            </div>
        `,
                action: () => {
                        try {
                                const token = document.getElementById('jwt-in').value;
                                const payload = JSON.parse(atob(token.split('.')[1]));
                                document.getElementById('jwt-out').innerText = JSON.stringify(payload, null, 2);
                        } catch (e) {
                                App.ui.toast("Invalid JWT");
                        }
                }
        });

        App.register('url-parser', {
                id: 'url-parser',
                functional: true,
                name: 'URL Parser',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <div class="space-y-2">
                <input id="url-in" class="w-full p-2 border rounded" placeholder="https://example.com/path?query=1">
                <button onclick="App.tools['url-parser'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Parse</button>
                <div id="url-out" class="p-2 bg-gray-100 rounded text-sm break-all"></div>
            </div>
        `,
                action: () => {
                        try {
                                const u = new URL(document.getElementById('url-in').value);
                                document.getElementById('url-out').innerHTML = `<b>Host:</b> ${u.hostname}<br><b>Path:</b> ${u.pathname}<br><b>Query:</b> ${u.search}<br><b>Protocol:</b> ${u.protocol}`;
                        } catch (e) {
                                App.ui.toast("Invalid URL");
                        }
                }
        });

        App.register('json-csv', {
                id: 'json-csv',
                functional: true,
                name: 'JSON to CSV',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <div class="space-y-2">
                <textarea id="j2c-in" class="w-full p-2 border rounded" rows="3" placeholder='[{"name":"A","age":20}]'></textarea>
                <button onclick="App.tools['json-csv'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Convert</button>
                <textarea id="j2c-out" class="w-full p-2 bg-gray-100 rounded text-xs" rows="3"></textarea>
            </div>
        `,
                action: () => {
                        try {
                                const j = JSON.parse(document.getElementById('j2c-in').value);
                                if (!Array.isArray(j)) throw new Error("Input must be array of objects");
                                const keys = Object.keys(j[0]);
                                const csv = [keys.join(','), ...j.map(r => keys.map(k => r[k]).join(','))].join('\n');
                                document.getElementById('j2c-out').value = csv;
                        } catch (e) {
                                App.ui.toast(e.message);
                        }
                }
        });

        App.register('csv-json', {
                id: 'csv-json',
                functional: true,
                name: 'CSV to JSON',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <div class="space-y-2">
                <textarea id="c2j-in" class="w-full p-2 border rounded" rows="3" placeholder="name,age\nA,20"></textarea>
                <button onclick="App.tools['csv-json'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Convert</button>
                <textarea id="c2j-out" class="w-full p-2 bg-gray-100 rounded text-xs" rows="3"></textarea>
            </div>
        `,
                action: () => {
                        const lines = document.getElementById('c2j-in').value.trim().split('\n');
                        const h = lines[0].split(',');
                        const res = lines.slice(1).map(l => {
                                const d = l.split(',');
                                return h.reduce((obj, k, i) => ({
                                        ...obj,
                                        [k]: d[i]
                                }), {});
                        });
                        document.getElementById('c2j-out').value = JSON.stringify(res, null, 2);
                }
        });

        App.register('slugify', {
                id: 'slugify',
                functional: true,
                name: 'Text to Slug',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <div class="space-y-2">
                <input id="slug-in" class="w-full p-2 border rounded" placeholder="Hello World!">
                <button onclick="App.tools['slugify'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Slugify</button>
                <div id="slug-out" class="p-2 bg-gray-100 rounded font-mono"></div>
            </div>
        `,
                action: () => {
                        const s = document.getElementById('slug-in').value;
                        document.getElementById('slug-out').innerText = s.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '-');
                }
        });

        App.register('curl-builder', {
                id: 'curl-builder',
                functional: true,
                name: 'Curl Builder',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <div class="space-y-2">
                <select id="cb-method" class="border p-1"><option>GET</option><option>POST</option></select>
                <input id="cb-url" class="border p-1 w-full" placeholder="URL">
                <input id="cb-head" class="border p-1 w-full" placeholder="Header (e.g. Auth: Bearer X)">
                <button onclick="App.tools['curl-builder'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Build</button>
                <div id="cb-out" class="p-2 bg-gray-100 rounded font-mono text-xs break-all"></div>
            </div>
        `,
                action: () => {
                        const m = document.getElementById('cb-method').value;
                        const u = document.getElementById('cb-url').value;
                        const h = document.getElementById('cb-head').value;
                        document.getElementById('cb-out').innerText = `curl -X ${m} "${u}" ${h ? `-H "${h}"` : ''}`;
                }
        });

        App.register('regex-test', {
                id: 'regex-test',
                functional: true,
                name: 'Regex Tester (Mini)',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <div class="space-y-2">
                <input id="rg-pat" class="w-full p-2 border rounded" placeholder="Pattern (e.g. ^[0-9]+$)">
                <input id="rg-str" class="w-full p-2 border rounded" placeholder="Test String">
                <button onclick="App.tools['regex-test'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Test</button>
                <div id="rg-out" class="p-2 bg-gray-100 rounded"></div>
            </div>
        `,
                action: () => {
                        try {
                                const p = new RegExp(document.getElementById('rg-pat').value);
                                const s = document.getElementById('rg-str').value;
                                const m = s.match(p);
                                document.getElementById('rg-out').innerText = m ? `Match Found: ${m[0]}` : "No Match";
                        } catch (e) {
                                App.ui.toast("Invalid Regex");
                        }
                }
        });

        App.register('cookie-parse', {
                id: 'cookie-parse',
                functional: true,
                name: 'Cookie String Parse',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <div class="space-y-2">
                <textarea id="cp-in" class="w-full p-2 border rounded" rows="3" placeholder="a=1; b=2;"></textarea>
                <button onclick="App.tools['cookie-parse'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Parse</button>
                <pre id="cp-out" class="p-2 bg-gray-100 rounded text-xs"></pre>
            </div>
        `,
                action: () => {
                        const s = document.getElementById('cp-in').value;
                        const o = s.split(';').reduce((acc, v) => {
                                const [k, val] = v.split('=').map(i => i.trim());
                                if (k) acc[k] = val;
                                return acc;
                        }, {});
                        document.getElementById('cp-out').innerText = JSON.stringify(o, null, 2);
                }
        });

        App.register('query-parser', {
                id: 'query-parser',
                functional: true,
                name: 'Query String Parser',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <div class="space-y-2">
                <input id="qs-in" class="w-full p-2 border rounded" placeholder="?a=1&b=2">
                <button onclick="App.tools['query-parser'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">To JSON</button>
                <pre id="qs-out" class="p-2 bg-gray-100 rounded text-xs"></pre>
            </div>
        `,
                action: () => {
                        const p = new URLSearchParams(document.getElementById('qs-in').value);
                        document.getElementById('qs-out').innerText = JSON.stringify(Object.fromEntries(p), null, 2);
                }
        });

        App.register('html-strip', {
                id: 'html-strip',
                functional: true,
                name: 'Strip HTML Tags',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <div class="space-y-2">
                <textarea id="hs-in" class="w-full p-2 border rounded" placeholder="<b>Bold</b> text"></textarea>
                <button onclick="App.tools['html-strip'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Strip</button>
                <div id="hs-out" class="p-2 bg-gray-100 rounded"></div>
            </div>
        `,
                action: () => {
                        const div = document.createElement("div");
                        div.innerHTML = document.getElementById('hs-in').value;
                        document.getElementById('hs-out').innerText = div.textContent || div.innerText || "";
                }
        });

        App.register('git-cheat', {
                id: 'git-cheat',
                functional: true,
                name: 'Git Cheat Sheet',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <div class="space-y-2">
                <select id="git-sel" onchange="App.tools['git-cheat'].action()" class="w-full border p-2"><option value="">Select Task...</option><option value="git init">Initialize Repo</option><option value="git commit -m 'msg'">Commit</option><option value="git checkout -b branch">New Branch</option><option value="git push origin main">Push</option></select>
                <div id="git-out" class="p-2 bg-gray-900 text-green-400 font-mono rounded">git ...</div>
            </div>
        `,
                action: () => {
                        document.getElementById('git-out').innerText = document.getElementById('git-sel').value;
                }
        });

        App.register('cron-text', {
                id: 'cron-text',
                functional: true,
                name: 'Simple Cron Gen',
                category: 'sys',
                categoryName: 'System',
                render: () => `
            <div class="space-y-2">
                <div class="grid grid-cols-5 gap-1 text-center text-xs"><span>Min</span><span>Hr</span><span>Day</span><span>Mth</span><span>Wk</span></div>
                <div class="grid grid-cols-5 gap-1"><input id="cr-1" value="*" class="border w-full"><input id="cr-2" value="*" class="border w-full"><input id="cr-3" value="*" class="border w-full"><input id="cr-4" value="*" class="border w-full"><input id="cr-5" value="*" class="border w-full"></div>
                <button onclick="App.tools['cron-text'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Build</button>
                <div id="cr-out" class="p-2 bg-gray-100 rounded font-mono text-center text-lg"></div>
            </div>
        `,
                action: () => {
                        const g = (i) => document.getElementById(i).value;
                        document.getElementById('cr-out').innerText = `${g('cr-1')} ${g('cr-2')} ${g('cr-3')} ${g('cr-4')} ${g('cr-5')}`;
                }
        });

        App.register('str-obfuscate', {
                id: 'str-obfuscate',
                functional: true,
                name: 'String Obfuscator',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <div class="space-y-2">
                <input id="so-in" class="w-full p-2 border rounded" placeholder="SecretString">
                <button onclick="App.tools['str-obfuscate'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Obfuscate (Base64)</button>
                <div id="so-out" class="p-2 bg-gray-100 rounded break-all"></div>
            </div>
        `,
                action: () => {
                        document.getElementById('so-out').innerText = btoa(document.getElementById('so-in').value).split('').reverse().join('');
                }
        });

        App.register('mime-lookup', {
                id: 'mime-lookup',
                functional: true,
                name: 'MIME Lookup',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <div class="space-y-2">
                <input id="mi-in" class="w-full p-2 border rounded" placeholder="Extension (e.g. .json)">
                <button onclick="App.tools['mime-lookup'].action()" class="bg-blue-600 text-white px-4 py-1 rounded">Lookup</button>
                <div id="mi-out" class="p-2 bg-gray-100 rounded"></div>
            </div>
        `,
                action: () => {
                        const m = {
                                '.html': 'text/html',
                                '.json': 'application/json',
                                '.css': 'text/css',
                                '.js': 'text/javascript',
                                '.png': 'image/png',
                                '.jpg': 'image/jpeg',
                                '.pdf': 'application/pdf'
                        };
                        const ext = document.getElementById('mi-in').value;
                        document.getElementById('mi-out').innerText = m[ext] || "Unknown common type";
                }
        });

        // ==========================================
        // 6. HARDWARE & DEVICE INFO
        // ==========================================

        App.register('keycode-info', {
                id: 'keycode-info',
                functional: true,
                name: 'Keycode Info',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <div class="space-y-2">
                <input id="kc-in" class="w-full p-4 border rounded bg-yellow-50 text-center" placeholder="Click here and press any key..." onkeydown="App.tools['keycode-info'].handle(event)">
                <div id="kc-out" class="p-4 bg-gray-100 rounded text-center text-xl font-bold">Key: - | Code: -</div>
            </div>
        `,
                handle: (e) => {
                        e.preventDefault();
                        document.getElementById('kc-out').innerText = `Key: ${e.key} | Code: ${e.keyCode} | CodeName: ${e.code}`;
                },
                action: () => {} // Handled inline
        });

        App.register('screen-res', {
                id: 'screen-res',
                functional: true,
                name: 'Screen Resolution',
                category: 'sys',
                categoryName: 'System',
                render: () => `
            <div class="p-4 bg-gray-100 rounded text-center">
                <button onclick="App.tools['screen-res'].action()" class="bg-blue-600 text-white px-4 py-1 rounded mb-2">Check</button>
                <div id="scr-out">Click Check</div>
            </div>
        `,
                action: () => {
                        document.getElementById('scr-out').innerHTML = `Window: ${window.innerWidth}x${window.innerHeight}<br>Screen: ${window.screen.width}x${window.screen.height}<br>DPR: ${window.devicePixelRatio}`;
                }
        });

        App.register('browser-info', {
                id: 'browser-info',
                functional: true,
                name: 'Navigator Info',
                category: 'sys',
                categoryName: 'System',
                render: () => `
            <button onclick="App.tools['browser-info'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full mb-2">Get Info</button>
            <div id="br-info-out" class="p-2 bg-gray-100 rounded text-sm"></div>
        `,
                action: () => {
                        const n = navigator;
                        document.getElementById('br-info-out').innerHTML = `Lang: ${n.language}<br>Cookies Enabled: ${n.cookieEnabled}<br>Platform: ${n.platform}<br>Cores: ${n.hardwareConcurrency || '?'}`;
                }
        });

        App.register('battery-stat', {
                id: 'battery-stat',
                functional: true,
                name: 'Battery Status',
                category: 'sys',
                categoryName: 'System',
                render: () => `
            <button onclick="App.tools['battery-stat'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full mb-2">Check Battery</button>
            <div id="bat-out" class="p-2 bg-gray-100 rounded"></div>
        `,
                action: () => {
                        if ('getBattery' in navigator) {
                                navigator.getBattery().then(b => {
                                        document.getElementById('bat-out').innerText = `Level: ${b.level * 100}% | Charging: ${b.charging ? 'Yes' : 'No'}`;
                                });
                        } else {
                                App.ui.toast("API not supported");
                        }
                }
        });

        App.register('geo-loc', {
                id: 'geo-loc',
                functional: true,
                name: 'Geolocation Test',
                category: 'sys',
                categoryName: 'System',
                render: () => `
            <button onclick="App.tools['geo-loc'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full mb-2">Get Coords</button>
            <div id="geo-out" class="p-2 bg-gray-100 rounded text-xs"></div>
        `,
                action: () => {
                        if (!navigator.geolocation) return App.ui.toast("Not supported");
                        navigator.geolocation.getCurrentPosition(
                                (p) => document.getElementById('geo-out').innerText = `Lat: ${p.coords.latitude}\nLng: ${p.coords.longitude}`,
                                (e) => document.getElementById('geo-out').innerText = `Error: ${e.message}`
                        );
                }
        });

        App.register('connection', {
                id: 'connection',
                functional: true,
                name: 'Network Info',
                category: 'network',
                categoryName: 'Network',
                render: () => `
            <button onclick="App.tools['connection'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full mb-2">Check Info</button>
            <div id="conn-out" class="p-2 bg-gray-100 rounded"></div>
        `,
                action: () => {
                        const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
                        if (c) document.getElementById('conn-out').innerText = `Type: ${c.effectiveType}\nDownlink: ~${c.downlink} Mbps\nRTT: ${c.rtt}ms`;
                        else App.ui.toast("API not supported");
                }
        });

        App.register('device-mem', {
                id: 'device-mem',
                functional: true,
                name: 'Device Memory',
                category: 'sys',
                categoryName: 'System',
                render: () => `
            <button onclick="App.tools['device-mem'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full mb-2">Check Memory</button>
            <div id="mem-out" class="p-2 bg-gray-100 rounded"></div>
        `,
                action: () => {
                        document.getElementById('mem-out').innerText = `Approx RAM: ${navigator.deviceMemory || '?'} GB`;
                }
        });

        // ==========================================
        // 7. MISCELLANEOUS (Common)
        // ==========================================

        App.register('aspect-ratio', {
                id: 'aspect-ratio',
                functional: true,
                name: 'Aspect Ratio Calc',
                category: 'css',
                categoryName: 'CSS',
                render: () => `
            <div class="flex gap-2 mb-2">
                <input id="ar-w" class="w-full border p-1" placeholder="Width">
                <input id="ar-h" class="w-full border p-1" placeholder="Height">
            </div>
            <button onclick="App.tools['aspect-ratio'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Calculate</button>
            <div id="ar-out" class="p-2 bg-gray-100 rounded mt-2"></div>
        `,
                action: () => {
                        const w = parseInt(document.getElementById('ar-w').value);
                        const h = parseInt(document.getElementById('ar-h').value);
                        const gcd = (a, b) => b ? gcd(b, a % b) : a;
                        const d = gcd(w, h);
                        document.getElementById('ar-out').innerText = `Ratio: ${w/d}:${h/d}`;
                }
        });

        App.register('list-shuffle', {
                id: 'list-shuffle',
                functional: true,
                name: 'List Randomizer',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <textarea id="ls-in" class="w-full p-2 border rounded" rows="4" placeholder="One item per line"></textarea>
            <button onclick="App.tools['list-shuffle'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full my-2">Shuffle</button>
            <textarea id="ls-out" class="w-full p-2 bg-gray-100 rounded" rows="4"></textarea>
        `,
                action: () => {
                        const arr = document.getElementById('ls-in').value.split('\n').filter(x => x.trim());
                        for (let i = arr.length - 1; i > 0; i--) {
                                const j = Math.floor(Math.random() * (i + 1));
                                [arr[i], arr[j]] = [arr[j], arr[i]];
                        }
                        document.getElementById('ls-out').value = arr.join('\n');
                }
        });

        App.register('phone-format', {
                id: 'phone-format',
                functional: true,
                name: 'Phone Formatter',
                category: 'dev',
                categoryName: 'DevTools',
                render: () => `
            <input id="ph-in" class="w-full p-2 border rounded mb-2" placeholder="1234567890">
            <button onclick="App.tools['phone-format'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Format (US)</button>
            <div id="ph-out" class="p-2 bg-gray-100 rounded mt-2"></div>
        `,
                action: () => {
                        const cleaned = ('' + document.getElementById('ph-in').value).replace(/\D/g, '');
                        const match = cleaned.match(/^(\d{3})(\d{3})(\d{4})$/);
                        document.getElementById('ph-out').innerText = match ? `(${match[1]}) ${match[2]}-${match[3]}` : "Invalid length";
                }
        });

        App.register('lorem-picsum', {
                id: 'lorem-picsum',
                functional: true,
                name: 'Placeholder Img URL',
                category: 'web',
                categoryName: 'Web Gen',
                render: () => `
            <div class="space-y-2">
                <input id="lp-w" class="w-full border p-1" placeholder="Width (200)">
                <input id="lp-h" class="w-full border p-1" placeholder="Height (300)">
                <button onclick="App.tools['lorem-picsum'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Get URL</button>
                <div id="lp-out" class="p-2 bg-gray-100 rounded select-all text-xs"></div>
            </div>
        `,
                action: () => {
                        const w = document.getElementById('lp-w').value || 200;
                        const h = document.getElementById('lp-h').value || 200;
                        document.getElementById('lp-out').innerText = `https://picsum.photos/${w}/${h}`;
                }
        });

        App.register('color-contrast', {
                id: 'color-contrast',
                functional: true,
                name: 'Contrast Checker',
                category: 'css',
                categoryName: 'CSS',
                render: () => `
            <div class="flex gap-2 mb-2">
                <input id="cc-fg" type="color" value="#000000" class="w-full h-10">
                <input id="cc-bg" type="color" value="#ffffff" class="w-full h-10">
            </div>
            <button onclick="App.tools['color-contrast'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Check</button>
            <div id="cc-out" class="p-2 bg-gray-100 rounded mt-2"></div>
        `,
                action: () => {
                        const lum = (hex) => {
                                const r = parseInt(hex.substr(1, 2), 16) / 255,
                                        g = parseInt(hex.substr(3, 2), 16) / 255,
                                        b = parseInt(hex.substr(5, 2), 16) / 255;
                                return 0.2126 * Math.pow(r, 2.2) + 0.7152 * Math.pow(g, 2.2) + 0.0722 * Math.pow(b, 2.2);
                        };
                        const l1 = lum(document.getElementById('cc-fg').value);
                        const l2 = lum(document.getElementById('cc-bg').value);
                        const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
                        document.getElementById('cc-out').innerText = `Ratio: ${ratio.toFixed(2)}`;
                }
        });

        // ==========================================
        // 9. MATH & CALCULATION (Batch 3)
        // ==========================================

        App.register('basic-calc', {
                id: 'basic-calc',
                functional: true,
                name: 'Simple Calculator',
                category: 'math',
                categoryName: 'Calc',
                render: () => `
            <div class="space-y-2">
                <input id="bc-exp" class="w-full p-2 border rounded text-right font-mono" placeholder="2 * (5 + 5)">
                <button onclick="App.tools['basic-calc'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Calculate</button>
                <div id="bc-out" class="p-2 bg-gray-100 rounded text-xl text-center font-bold">= 0</div>
            </div>
        `,
                action: () => {
                        try {
                                // Warning: eval is dangerous, but for a simple client-side tool without backend, it works.
                                const val = eval(document.getElementById('bc-exp').value.replace(/[^-()\d/*+.]/g, ''));
                                document.getElementById('bc-out').innerText = `= ${val}`;
                        } catch {
                                App.ui.toast("Invalid Expression");
                        }
                }
        });

        App.register('age-calc', {
                id: 'age-calc',
                functional: true,
                name: 'Age Calculator',
                category: 'math',
                categoryName: 'Calc',
                render: () => `
            <input type="date" id="age-dob" class="w-full p-2 border rounded mb-2">
            <button onclick="App.tools['age-calc'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Calculate Age</button>
            <div id="age-out" class="p-2 bg-gray-100 rounded mt-2"></div>
        `,
                action: () => {
                        const dob = new Date(document.getElementById('age-dob').value);
                        const diff = Date.now() - dob.getTime();
                        const ageDate = new Date(diff);
                        document.getElementById('age-out').innerText = `${Math.abs(ageDate.getUTCFullYear() - 1970)} years`;
                }
        });

        App.register('prime-check', {
                id: 'prime-check',
                functional: true,
                name: 'Prime Number Checker',
                category: 'math',
                categoryName: 'Calc',
                render: () => `
            <input type="number" id="pc-num" class="w-full p-2 border rounded mb-2" placeholder="Number">
            <button onclick="App.tools['prime-check'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Check</button>
            <div id="pc-out" class="p-2 bg-gray-100 rounded mt-2"></div>
        `,
                action: () => {
                        const n = parseInt(document.getElementById('pc-num').value);
                        if (n <= 1) return document.getElementById('pc-out').innerText = "Not Prime";
                        for (let i = 2; i <= Math.sqrt(n); i++)
                                if (n % i === 0) return document.getElementById('pc-out').innerText = "Not Prime";
                        document.getElementById('pc-out').innerText = "Is Prime!";
                }
        });

        App.register('gcd-lcm', {
                id: 'gcd-lcm',
                functional: true,
                name: 'GCD / LCM Calc',
                category: 'math',
                categoryName: 'Calc',
                render: () => `
            <div class="flex gap-2 mb-2"><input id="gl-a" class="w-full border p-1" type="number"><input id="gl-b" class="w-full border p-1" type="number"></div>
            <button onclick="App.tools['gcd-lcm'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Calculate</button>
            <div id="gl-out" class="p-2 bg-gray-100 rounded mt-2 text-xs"></div>
        `,
                action: () => {
                        const a = parseInt(document.getElementById('gl-a').value),
                                b = parseInt(document.getElementById('gl-b').value);
                        const gcd = (x, y) => !y ? x : gcd(y, x % y);
                        const lcm = (x, y) => (x * y) / gcd(x, y);
                        document.getElementById('gl-out').innerHTML = `GCD: ${gcd(a,b)}<br>LCM: ${lcm(a,b)}`;
                }
        });

        App.register('random-gen', {
                id: 'random-gen',
                functional: true,
                name: 'Random Number Gen',
                category: 'math',
                categoryName: 'Calc',
                render: () => `
            <div class="flex gap-2 mb-2"><input id="rn-min" class="w-full border p-1" placeholder="Min" value="1"><input id="rn-max" class="w-full border p-1" placeholder="Max" value="100"></div>
            <button onclick="App.tools['random-gen'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Generate</button>
            <div id="rn-out" class="p-4 bg-gray-100 rounded mt-2 text-center text-2xl font-bold">?</div>
        `,
                action: () => {
                        const min = Math.ceil(document.getElementById('rn-min').value);
                        const max = Math.floor(document.getElementById('rn-max').value);
                        document.getElementById('rn-out').innerText = Math.floor(Math.random() * (max - min + 1)) + min;
                }
        });

        App.register('percent-calc', {
                id: 'percent-calc',
                functional: true,
                name: 'Percentage Calc',
                category: 'math',
                categoryName: 'Calc',
                render: () => `
            <div class="flex items-center gap-2 mb-2">What is <input id="pc-x" class="w-16 border p-1" type="number">% of <input id="pc-y" class="w-16 border p-1" type="number">?</div>
            <button onclick="App.tools['percent-calc'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Calculate</button>
            <div id="pc-res" class="p-2 bg-gray-100 rounded mt-2 text-center font-bold"></div>
        `,
                action: () => {
                        const x = document.getElementById('pc-x').value,
                                y = document.getElementById('pc-y').value;
                        document.getElementById('pc-res').innerText = (x / 100) * y;
                }
        });

        App.register('avg-calc', {
                id: 'avg-calc',
                functional: true,
                name: 'Average Calculator',
                category: 'math',
                categoryName: 'Calc',
                render: () => `
            <input id="avg-in" class="w-full p-2 border rounded mb-2" placeholder="10, 20, 30...">
            <button onclick="App.tools['avg-calc'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Calc Mean</button>
            <div id="avg-out" class="p-2 bg-gray-100 rounded mt-2"></div>
        `,
                action: () => {
                        const nums = document.getElementById('avg-in').value.split(',').map(Number).filter(n => !isNaN(n));
                        const sum = nums.reduce((a, b) => a + b, 0);
                        document.getElementById('avg-out').innerText = nums.length ? (sum / nums.length).toFixed(2) : 0;
                }
        });

        App.register('factorial', {
                id: 'factorial',
                functional: true,
                name: 'Factorial Calc',
                category: 'math',
                categoryName: 'Calc',
                render: () => `
            <input type="number" id="fac-n" class="w-full p-2 border rounded mb-2" placeholder="n">
            <button onclick="App.tools['factorial'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">n!</button>
            <div id="fac-out" class="p-2 bg-gray-100 rounded mt-2 break-all text-xs"></div>
        `,
                action: () => {
                        let n = parseInt(document.getElementById('fac-n').value),
                                f = 1;
                        for (let i = 2; i <= n; i++) f *= i;
                        document.getElementById('fac-out').innerText = f;
                }
        });

        App.register('bmi-calc', {
                id: 'bmi-calc',
                functional: true,
                name: 'BMI Calculator',
                category: 'math',
                categoryName: 'Calc',
                render: () => `
            <div class="flex gap-2 mb-2"><input id="bmi-w" class="w-full border p-1" placeholder="Weight (kg)"><input id="bmi-h" class="w-full border p-1" placeholder="Height (cm)"></div>
            <button onclick="App.tools['bmi-calc'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Calculate</button>
            <div id="bmi-out" class="p-2 bg-gray-100 rounded mt-2 text-center"></div>
        `,
                action: () => {
                        const w = parseFloat(document.getElementById('bmi-w').value);
                        const h = parseFloat(document.getElementById('bmi-h').value) / 100;
                        const bmi = (w / (h * h)).toFixed(1);
                        document.getElementById('bmi-out').innerText = `BMI: ${bmi}`;
                }
        });

        App.register('sqrt-calc', {
                id: 'sqrt-calc',
                functional: true,
                name: 'Square Root',
                category: 'math',
                categoryName: 'Calc',
                render: () => `
            <input type="number" id="sq-n" class="w-full p-2 border rounded mb-2" placeholder="Number">
            <button onclick="document.getElementById('sq-out').innerText = Math.sqrt(document.getElementById('sq-n').value)" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Calculate</button>
            <div id="sq-out" class="p-2 bg-gray-100 rounded mt-2"></div>
        `,
                action: () => {}
        });

        // ==========================================
        // 10. FINANCE
        // ==========================================

        App.register('loan-calc', {
                id: 'loan-calc',
                functional: true,
                name: 'Loan Calculator',
                category: 'finance',
                categoryName: 'Finance',
                render: () => `
            <div class="space-y-2">
                <input id="lc-p" class="w-full border p-1" placeholder="Amount ($)">
                <input id="lc-r" class="w-full border p-1" placeholder="Interest Rate (%)">
                <input id="lc-n" class="w-full border p-1" placeholder="Months">
                <button onclick="App.tools['loan-calc'].action()" class="bg-green-600 text-white px-4 py-1 rounded w-full">Calculate PMT</button>
                <div id="lc-out" class="p-2 bg-gray-100 rounded font-bold text-center"></div>
            </div>
        `,
                action: () => {
                        const p = parseFloat(document.getElementById('lc-p').value);
                        const r = parseFloat(document.getElementById('lc-r').value) / 100 / 12;
                        const n = parseFloat(document.getElementById('lc-n').value);
                        const pmt = (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
                        document.getElementById('lc-out').innerText = `$${pmt.toFixed(2)} / month`;
                }
        });

        App.register('tip-calc', {
                id: 'tip-calc',
                functional: true,
                name: 'Tip Calculator',
                category: 'finance',
                categoryName: 'Finance',
                render: () => `
            <div class="flex gap-2 mb-2"><input id="tc-bill" class="w-full border p-1" placeholder="Bill"><input id="tc-perc" class="w-16 border p-1" placeholder="%" value="15"></div>
            <button onclick="App.tools['tip-calc'].action()" class="bg-green-600 text-white px-4 py-1 rounded w-full">Calc</button>
            <div id="tc-out" class="p-2 bg-gray-100 rounded mt-2"></div>
        `,
                action: () => {
                        const b = parseFloat(document.getElementById('tc-bill').value);
                        const p = parseFloat(document.getElementById('tc-perc').value) / 100;
                        document.getElementById('tc-out').innerText = `Tip: ${(b*p).toFixed(2)} | Total: ${(b*(1+p)).toFixed(2)}`;
                }
        });

        App.register('discount-calc', {
                id: 'discount-calc',
                functional: true,
                name: 'Discount Calc',
                category: 'finance',
                categoryName: 'Finance',
                render: () => `
            <div class="flex gap-2 mb-2"><input id="dc-price" class="w-full border p-1" placeholder="Price"><input id="dc-off" class="w-16 border p-1" placeholder="% Off"></div>
            <button onclick="App.tools['discount-calc'].action()" class="bg-green-600 text-white px-4 py-1 rounded w-full">Calc</button>
            <div id="dc-out" class="p-2 bg-gray-100 rounded mt-2"></div>
        `,
                action: () => {
                        const p = parseFloat(document.getElementById('dc-price').value);
                        const d = parseFloat(document.getElementById('dc-off').value) / 100;
                        document.getElementById('dc-out').innerText = `Final: ${(p*(1-d)).toFixed(2)} (Saved ${(p*d).toFixed(2)})`;
                }
        });

        App.register('salary-conv', {
                id: 'salary-conv',
                functional: true,
                name: 'Salary Converter',
                category: 'finance',
                categoryName: 'Finance',
                render: () => `
            <input id="sc-hr" class="w-full p-2 border rounded mb-2" placeholder="Hourly Rate ($)">
            <button onclick="App.tools['salary-conv'].action()" class="bg-green-600 text-white px-4 py-1 rounded w-full">Convert</button>
            <div id="sc-out" class="p-2 bg-gray-100 rounded mt-2 text-xs"></div>
        `,
                action: () => {
                        const h = parseFloat(document.getElementById('sc-hr').value);
                        document.getElementById('sc-out').innerHTML = `Weekly: $${h*40}<br>Monthly: $${h*173.33}<br>Yearly: $${h*2080}`;
                }
        });

        App.register('compound-int', {
                id: 'compound-int',
                functional: true,
                name: 'Compound Interest',
                category: 'finance',
                categoryName: 'Finance',
                render: () => `
            <div class="grid grid-cols-2 gap-2 mb-2">
                <input id="ci-p" class="border p-1" placeholder="Principal">
                <input id="ci-r" class="border p-1" placeholder="Rate %">
                <input id="ci-t" class="border p-1" placeholder="Years">
                <input id="ci-n" class="border p-1" placeholder="Times/Yr" value="12">
            </div>
            <button onclick="App.tools['compound-int'].action()" class="bg-green-600 text-white px-4 py-1 rounded w-full">Calc</button>
            <div id="ci-out" class="p-2 bg-gray-100 rounded mt-2 font-bold"></div>
        `,
                action: () => {
                        const P = parseFloat(document.getElementById('ci-p').value),
                                r = parseFloat(document.getElementById('ci-r').value) / 100;
                        const t = parseFloat(document.getElementById('ci-t').value),
                                n = parseFloat(document.getElementById('ci-n').value);
                        const A = P * Math.pow((1 + r / n), n * t);
                        document.getElementById('ci-out').innerText = `Total: $${A.toFixed(2)}`;
                }
        });

        App.register('sales-tax', {
                id: 'sales-tax',
                functional: true,
                name: 'Sales Tax Calc',
                category: 'finance',
                categoryName: 'Finance',
                render: () => `
            <div class="flex gap-2 mb-2"><input id="st-amt" class="w-full border p-1" placeholder="Amount"><input id="st-tax" class="w-16 border p-1" placeholder="Tax %"></div>
            <button onclick="App.tools['sales-tax'].action()" class="bg-green-600 text-white px-4 py-1 rounded w-full">Add Tax</button>
            <div id="st-out" class="p-2 bg-gray-100 rounded mt-2"></div>
        `,
                action: () => {
                        const a = parseFloat(document.getElementById('st-amt').value);
                        const t = parseFloat(document.getElementById('st-tax').value) / 100;
                        document.getElementById('st-out').innerText = `Total: ${(a * (1+t)).toFixed(2)}`;
                }
        });

        App.register('roi-calc', {
                id: 'roi-calc',
                functional: true,
                name: 'ROI Calculator',
                category: 'finance',
                categoryName: 'Finance',
                render: () => `
            <div class="flex gap-2 mb-2"><input id="roi-inv" class="w-full border p-1" placeholder="Invested"><input id="roi-ret" class="w-full border p-1" placeholder="Returned"></div>
            <button onclick="App.tools['roi-calc'].action()" class="bg-green-600 text-white px-4 py-1 rounded w-full">Calc ROI</button>
            <div id="roi-out" class="p-2 bg-gray-100 rounded mt-2 font-bold"></div>
        `,
                action: () => {
                        const i = parseFloat(document.getElementById('roi-inv').value),
                                r = parseFloat(document.getElementById('roi-ret').value);
                        document.getElementById('roi-out').innerText = `ROI: ${((r-i)/i * 100).toFixed(2)}%`;
                }
        });

        // ==========================================
        // 11. DATE & TIME
        // ==========================================

        App.register('date-add', {
                id: 'date-add',
                functional: true,
                name: 'Date Adder',
                category: 'time',
                categoryName: 'Date',
                render: () => `
            <div class="space-y-2">
                <input type="date" id="da-in" class="w-full border p-1">
                <input type="number" id="da-days" class="w-full border p-1" placeholder="Days to add (or negative)">
                <button onclick="App.tools['date-add'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Calc Date</button>
                <div id="da-out" class="p-2 bg-gray-100 rounded"></div>
            </div>
        `,
                action: () => {
                        const d = new Date(document.getElementById('da-in').value);
                        d.setDate(d.getDate() + parseInt(document.getElementById('da-days').value));
                        document.getElementById('da-out').innerText = d.toDateString();
                }
        });

        App.register('time-diff', {
                id: 'time-diff',
                functional: true,
                name: 'Time Difference',
                category: 'time',
                categoryName: 'Date',
                render: () => `
            <div class="flex gap-2 mb-2"><input type="time" id="td-1" class="w-full border"><input type="time" id="td-2" class="w-full border"></div>
            <button onclick="App.tools['time-diff'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Diff</button>
            <div id="td-out" class="p-2 bg-gray-100 rounded mt-2"></div>
        `,
                action: () => {
                        const t1 = document.getElementById('td-1').valueAsDate,
                                t2 = document.getElementById('td-2').valueAsDate;
                        if (!t1 || !t2) return;
                        const diffMs = Math.abs(t2 - t1);
                        const diffMins = Math.floor((diffMs / 1000) / 60);
                        document.getElementById('td-out').innerText = `${Math.floor(diffMins/60)}h ${diffMins%60}m`;
                }
        });

        App.register('stopwatch', {
                id: 'stopwatch',
                functional: true,
                name: 'Stopwatch',
                category: 'time',
                categoryName: 'Time',
                render: () => `
            <div id="sw-display" class="text-3xl font-mono text-center mb-4 p-4 bg-gray-900 text-green-400 rounded">00:00:00</div>
            <div class="flex gap-2">
                <button onclick="App.tools['stopwatch'].start()" class="flex-1 bg-green-600 text-white rounded">Start</button>
                <button onclick="App.tools['stopwatch'].stop()" class="flex-1 bg-red-600 text-white rounded">Stop</button>
                <button onclick="App.tools['stopwatch'].reset()" class="flex-1 bg-gray-600 text-white rounded">Reset</button>
            </div>
        `,
                start: () => {
                        clearToolInterval();
                        let start = Date.now();
                        window.currentToolInterval = setInterval(() => {
                                const ms = Date.now() - start;
                                const sec = Math.floor(ms / 1000);
                                document.getElementById('sw-display').innerText = new Date(ms).toISOString().slice(11, 19);
                        }, 100);
                },
                stop: () => clearToolInterval(),
                reset: () => {
                        clearToolInterval();
                        document.getElementById('sw-display').innerText = "00:00:00";
                }
        });

        App.register('pomodoro', {
                id: 'pomodoro',
                functional: true,
                name: 'Pomodoro Timer',
                category: 'time',
                categoryName: 'Time',
                render: () => `
            <div id="pm-display" class="text-4xl font-bold text-center mb-4 p-4">25:00</div>
            <button onclick="App.tools['pomodoro'].start()" class="bg-red-500 text-white px-4 py-2 rounded w-full">Start 25m</button>
        `,
                start: () => {
                        clearToolInterval();
                        let min = 25,
                                sec = 0;
                        const display = document.getElementById('pm-display');
                        window.currentToolInterval = setInterval(() => {
                                if (sec == 0) {
                                        if (min == 0) {
                                                clearToolInterval();
                                                alert('Done!');
                                                return;
                                        }
                                        min--;
                                        sec = 59;
                                } else sec--;
                                display.innerText = `${min}:${sec<10?'0'+sec:sec}`;
                        }, 1000);
                }
        });

        App.register('leap-year', {
                id: 'leap-year',
                functional: true,
                name: 'Leap Year Check',
                category: 'time',
                categoryName: 'Date',
                render: () => `
            <input type="number" id="ly-yr" class="w-full border p-2 mb-2" placeholder="Year (e.g. 2024)">
            <button onclick="App.tools['leap-year'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Check</button>
            <div id="ly-out" class="p-2 bg-gray-100 rounded mt-2 text-center"></div>
        `,
                action: () => {
                        const y = parseInt(document.getElementById('ly-yr').value);
                        const isLeap = (y % 4 == 0 && y % 100 != 0) || (y % 400 == 0);
                        document.getElementById('ly-out').innerText = isLeap ? "Leap Year" : "Not a Leap Year";
                }
        });

        App.register('week-num', {
                id: 'week-num',
                functional: true,
                name: 'Week Number',
                category: 'time',
                categoryName: 'Date',
                render: () => `
            <button onclick="App.tools['week-num'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Get Current Week</button>
            <div id="wn-out" class="p-2 bg-gray-100 rounded mt-2 text-center font-bold text-2xl"></div>
        `,
                action: () => {
                        const d = new Date();
                        const start = new Date(d.getFullYear(), 0, 1);
                        const days = Math.floor((d - start) / (24 * 60 * 60 * 1000));
                        document.getElementById('wn-out').innerText = Math.ceil(days / 7);
                }
        });

        App.register('min-conv', {
                id: 'min-conv',
                functional: true,
                name: 'Minutes Converter',
                category: 'time',
                categoryName: 'Time',
                render: () => `
            <input type="number" id="mc-min" class="w-full border p-2 mb-2" placeholder="Minutes">
            <button onclick="App.tools['min-conv'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Convert</button>
            <div id="mc-out" class="p-2 bg-gray-100 rounded mt-2 text-xs"></div>
        `,
                action: () => {
                        const m = parseInt(document.getElementById('mc-min').value);
                        document.getElementById('mc-out').innerText = `${(m/60).toFixed(2)} hours | ${(m/1440).toFixed(3)} days`;
                }
        });

        // ==========================================
        // 12. UNIT CONVERTERS
        // ==========================================

        App.register('file-size', {
                id: 'file-size',
                functional: true,
                name: 'File Size Conv',
                category: 'converter',
                categoryName: 'Data',
                render: () => `
            <div class="flex gap-2 mb-2"><input id="fs-in" class="w-full border p-1" placeholder="Val"><select id="fs-u" class="border p-1"><option value="KB">KB</option><option value="MB">MB</option><option value="GB">GB</option></select></div>
            <button onclick="App.tools['file-size'].action()" class="bg-purple-600 text-white px-4 py-1 rounded w-full">To Bytes</button>
            <div id="fs-out" class="p-2 bg-gray-100 rounded mt-2 break-all"></div>
        `,
                action: () => {
                        const v = parseFloat(document.getElementById('fs-in').value);
                        const u = document.getElementById('fs-u').value;
                        const m = u === 'KB' ? 1024 : u === 'MB' ? 1048576 : 1073741824;
                        document.getElementById('fs-out').innerText = `${(v*m).toLocaleString()} Bytes`;
                }
        });

        App.register('temp-conv', {
                id: 'temp-conv',
                functional: true,
                name: 'Temp Converter',
                category: 'converter',
                categoryName: 'Unit',
                render: () => `
            <div class="flex gap-2 mb-2"><input id="tmp-val" class="w-full border p-1" placeholder="°C"><button onclick="App.tools['temp-conv'].action()" class="bg-purple-600 text-white px-4 rounded">To °F</button></div>
            <div id="tmp-out" class="p-2 bg-gray-100 rounded text-center"></div>
        `,
                action: () => {
                        const c = parseFloat(document.getElementById('tmp-val').value);
                        document.getElementById('tmp-out').innerText = `${(c * 9/5 + 32).toFixed(1)} °F`;
                }
        });

        App.register('speed-conv', {
                id: 'speed-conv',
                functional: true,
                name: 'Speed Converter',
                category: 'converter',
                categoryName: 'Unit',
                render: () => `
            <div class="flex gap-2 mb-2"><input id="sp-val" class="w-full border p-1" placeholder="km/h"><button onclick="App.tools['speed-conv'].action()" class="bg-purple-600 text-white px-4 rounded">To mph</button></div>
            <div id="sp-out" class="p-2 bg-gray-100 rounded text-center"></div>
        `,
                action: () => {
                        const k = parseFloat(document.getElementById('sp-val').value);
                        document.getElementById('sp-out').innerText = `${(k * 0.621371).toFixed(2)} mph`;
                }
        });

        App.register('data-transfer', {
                id: 'data-transfer',
                functional: true,
                name: 'Data Transfer Time',
                category: 'converter',
                categoryName: 'Data',
                render: () => `
            <div class="space-y-2">
                <input id="dt-size" class="w-full border p-1" placeholder="File Size (GB)">
                <input id="dt-speed" class="w-full border p-1" placeholder="Speed (Mbps)">
                <button onclick="App.tools['data-transfer'].action()" class="bg-purple-600 text-white px-4 py-1 rounded w-full">Calc Time</button>
                <div id="dt-out" class="p-2 bg-gray-100 rounded"></div>
            </div>
        `,
                action: () => {
                        const sizeMb = parseFloat(document.getElementById('dt-size').value) * 8000; // GB to Mb
                        const speed = parseFloat(document.getElementById('dt-speed').value);
                        const sec = sizeMb / speed;
                        document.getElementById('dt-out').innerText = `~${(sec/60).toFixed(1)} mins`;
                }
        });

        App.register('roman-num', {
                id: 'roman-num',
                functional: true,
                name: 'Roman Numerals',
                category: 'converter',
                categoryName: 'Unit',
                render: () => `
            <input id="rn-in" class="w-full border p-2 mb-2" placeholder="Number (e.g. 2023)">
            <button onclick="App.tools['roman-num'].action()" class="bg-purple-600 text-white px-4 py-1 rounded w-full">Convert</button>
            <div id="rn-res" class="p-2 bg-gray-100 rounded mt-2 text-center font-serif"></div>
        `,
                action: () => {
                        let num = parseInt(document.getElementById('rn-in').value);
                        const lookup = {
                                M: 1000,
                                CM: 900,
                                D: 500,
                                CD: 400,
                                C: 100,
                                XC: 90,
                                L: 50,
                                XL: 40,
                                X: 10,
                                IX: 9,
                                V: 5,
                                IV: 4,
                                I: 1
                        };
                        let roman = '';
                        for (let i in lookup) {
                                while (num >= lookup[i]) {
                                        roman += i;
                                        num -= lookup[i];
                                }
                        }
                        document.getElementById('rn-res').innerText = roman;
                }
        });

        App.register('bin-dec-hex', {
                id: 'bin-dec-hex',
                functional: true,
                name: 'Bin/Dec/Hex',
                category: 'converter',
                categoryName: 'Data',
                render: () => `
            <div class="space-y-2">
                <input id="bdh-dec" class="w-full border p-1" placeholder="Decimal" oninput="App.tools['bin-dec-hex'].conv('dec')">
                <input id="bdh-bin" class="w-full border p-1" placeholder="Binary" oninput="App.tools['bin-dec-hex'].conv('bin')">
                <input id="bdh-hex" class="w-full border p-1" placeholder="Hex" oninput="App.tools['bin-dec-hex'].conv('hex')">
            </div>
        `,
                conv: (type) => {
                        const d = document.getElementById('bdh-dec'),
                                b = document.getElementById('bdh-bin'),
                                h = document.getElementById('bdh-hex');
                        let val = parseInt(type === 'dec' ? d.value : type === 'bin' ? b.value : h.value, type === 'dec' ? 10 : type === 'bin' ? 2 : 16);
                        if (isNaN(val)) return;
                        if (type !== 'dec') d.value = val;
                        if (type !== 'bin') b.value = val.toString(2);
                        if (type !== 'hex') h.value = val.toString(16).toUpperCase();
                }
        });

        App.register('ascii-hex', {
                id: 'ascii-hex',
                functional: true,
                name: 'ASCII to Hex',
                category: 'converter',
                categoryName: 'Data',
                render: () => `
            <input id="ah-in" class="w-full border p-2 mb-2" placeholder="Text">
            <button onclick="App.tools['ascii-hex'].action()" class="bg-purple-600 text-white px-4 py-1 rounded w-full">Convert</button>
            <div id="ah-out" class="p-2 bg-gray-100 rounded mt-2 break-all text-xs"></div>
        `,
                action: () => {
                        const s = document.getElementById('ah-in').value;
                        let h = '';
                        for (let i = 0; i < s.length; i++) h += s.charCodeAt(i).toString(16) + ' ';
                        document.getElementById('ah-out').innerText = h;
                }
        });

        App.register('ppi-calc', {
                id: 'ppi-calc',
                functional: true,
                name: 'PPI/DPI Calc',
                category: 'converter',
                categoryName: 'Screen',
                render: () => `
            <div class="flex gap-2 mb-2"><input id="ppi-w" class="w-full border p-1" placeholder="W px"><input id="ppi-h" class="w-full border p-1" placeholder="H px"></div>
            <input id="ppi-d" class="w-full border p-1 mb-2" placeholder="Diagonal (inch)">
            <button onclick="App.tools['ppi-calc'].action()" class="bg-purple-600 text-white px-4 py-1 rounded w-full">Calc</button>
            <div id="ppi-out" class="p-2 bg-gray-100 rounded mt-2 text-center"></div>
        `,
                action: () => {
                        const w = document.getElementById('ppi-w').value,
                                h = document.getElementById('ppi-h').value,
                                d = document.getElementById('ppi-d').value;
                        const diagPx = Math.sqrt(w * w + h * h);
                        document.getElementById('ppi-out').innerText = `${(diagPx/d).toFixed(2)} PPI`;
                }
        });

        App.register('fuel-eff', {
                id: 'fuel-eff',
                functional: true,
                name: 'Fuel Efficiency',
                category: 'converter',
                categoryName: 'Unit',
                render: () => `
            <div class="flex gap-2 mb-2"><input id="fe-mpg" class="w-full border p-1" placeholder="MPG"><button onclick="App.tools['fuel-eff'].toL()" class="bg-purple-600 text-white px-2 rounded">To L/100km</button></div>
            <div id="fe-out" class="p-2 bg-gray-100 rounded text-center"></div>
        `,
                toL: () => {
                        const mpg = parseFloat(document.getElementById('fe-mpg').value);
                        document.getElementById('fe-out').innerText = `${(235.215 / mpg).toFixed(2)} L/100km`;
                }
        });

        App.register('cooking-conv', {
                id: 'cooking-conv',
                functional: true,
                name: 'Cooking Unit',
                category: 'converter',
                categoryName: 'Unit',
                render: () => `
            <div class="flex gap-2 mb-2"><input id="ck-val" class="w-full border p-1" placeholder="Cups"><button onclick="App.tools['cooking-conv'].action()" class="bg-purple-600 text-white px-2 rounded">To ml</button></div>
            <div id="ck-out" class="p-2 bg-gray-100 rounded text-center"></div>
        `,
                action: () => {
                        const v = parseFloat(document.getElementById('ck-val').value);
                        document.getElementById('ck-out').innerText = `${(v * 236.588).toFixed(1)} ml`;
                }
        });

        App.register('angle-conv', {
                id: 'angle-conv',
                functional: true,
                name: 'Deg <-> Rad',
                category: 'converter',
                categoryName: 'Math',
                render: () => `
            <input id="ac-in" class="w-full border p-2 mb-2" placeholder="Degrees">
            <button onclick="App.tools['angle-conv'].action()" class="bg-purple-600 text-white px-4 py-1 rounded w-full">To Radians</button>
            <div id="ac-out" class="p-2 bg-gray-100 rounded mt-2"></div>
        `,
                action: () => {
                        const d = parseFloat(document.getElementById('ac-in').value);
                        document.getElementById('ac-out').innerText = `${(d * (Math.PI/180)).toFixed(4)} rad`;
                }
        });

        App.register('pressure-conv', {
                id: 'pressure-conv',
                functional: true,
                name: 'Pressure Conv',
                category: 'converter',
                categoryName: 'Unit',
                render: () => `
            <div class="flex gap-2 mb-2"><input id="pc-bar" class="w-full border p-1" placeholder="Bar"><button onclick="App.tools['pressure-conv'].action()" class="bg-purple-600 text-white px-2 rounded">To PSI</button></div>
            <div id="pc-res-out" class="p-2 bg-gray-100 rounded text-center"></div>
        `,
                action: () => {
                        const b = parseFloat(document.getElementById('pc-bar').value);
                        document.getElementById('pc-res-out').innerText = `${(b * 14.5038).toFixed(2)} PSI`;
                }
        });

        App.register('power-conv', {
                id: 'power-conv',
                functional: true,
                name: 'Power Conv',
                category: 'converter',
                categoryName: 'Unit',
                render: () => `
            <div class="flex gap-2 mb-2"><input id="pw-hp" class="w-full border p-1" placeholder="Horsepower"><button onclick="App.tools['power-conv'].action()" class="bg-purple-600 text-white px-2 rounded">To kW</button></div>
            <div id="pw-out" class="p-2 bg-gray-100 rounded text-center"></div>
        `,
                action: () => {
                        const hp = parseFloat(document.getElementById('pw-hp').value);
                        document.getElementById('pw-out').innerText = `${(hp * 0.7457).toFixed(2)} kW`;
                }
        });

        App.register('area-calc', {
                id: 'area-calc',
                functional: true,
                name: 'Area Calculator',
                category: 'math',
                categoryName: 'Geo',
                render: () => `
            <select id="ac-shape" class="w-full border p-2 mb-2" onchange="document.getElementById('ac-in2').style.display = this.value==='circle'?'none':'block'">
                <option value="rect">Rectangle (W, H)</option>
                <option value="circle">Circle (Radius)</option>
            </select>
            <div class="flex gap-2 mb-2"><input id="ac-in1" class="w-full border p-1" placeholder="W / R"><input id="ac-in2" class="w-full border p-1" placeholder="H"></div>
            <button onclick="App.tools['area-calc'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Calc</button>
            <div id="ac-res" class="p-2 bg-gray-100 rounded mt-2"></div>
        `,
                action: () => {
                        const s = document.getElementById('ac-shape').value;
                        const v1 = parseFloat(document.getElementById('ac-in1').value);
                        const v2 = parseFloat(document.getElementById('ac-in2').value);
                        const r = s === 'circle' ? Math.PI * v1 * v1 : v1 * v2;
                        document.getElementById('ac-res').innerText = `Area: ${r.toFixed(2)}`;
                }
        });

        App.register('volume-calc', {
                id: 'volume-calc',
                functional: true,
                name: 'Volume Calculator',
                category: 'math',
                categoryName: 'Geo',
                render: () => `
            <input id="vc-l" class="border p-1 w-full mb-1" placeholder="Length">
            <input id="vc-w" class="border p-1 w-full mb-1" placeholder="Width">
            <input id="vc-h" class="border p-1 w-full mb-1" placeholder="Height">
            <button onclick="App.tools['volume-calc'].action()" class="bg-blue-600 text-white px-4 py-1 rounded w-full">Calc Box Volume</button>
            <div id="vc-out" class="p-2 bg-gray-100 rounded mt-2"></div>
        `,
                action: () => {
                        const l = parseFloat(document.getElementById('vc-l').value);
                        const w = parseFloat(document.getElementById('vc-w').value);
                        const h = parseFloat(document.getElementById('vc-h').value);
                        document.getElementById('vc-out').innerText = `Volume: ${(l*w*h).toFixed(2)}`;
                }
        });

        // ==========================================
        // 13. FINANCE (HP-12C Style)
        // ==========================================

        App.register('hp12c-calc', {
                id: 'hp12c-calc',
                functional: true,
                name: 'HP-12C Simulator',
                category: 'finance',
                categoryName: 'Finance',

                // Estado interno para simular a memória da calculadora
                state: {
                        stack: [0, 0, 0, 0], // T, Z, Y, X
                        memory: {
                                n: 0,
                                i: 0,
                                PV: 0,
                                PMT: 0,
                                FV: 0
                        },
                        input: '',
                        entering: false
                },

                render: () => `
            <div class="bg-[#1a1a1a] p-4 rounded-lg shadow-xl max-w-md mx-auto border border-gray-700">
                <div class="bg-[#c5dcb8] border-4 border-gray-600 rounded mb-4 p-2 relative shadow-inner">
                    <div id="hp-display" class="text-right text-3xl font-mono text-black tracking-widest font-bold">0.00</div>
                    <div class="text-[10px] text-gray-600 absolute bottom-0 left-1 font-bold">f</div>
                    <div class="text-[10px] text-gray-600 absolute bottom-0 left-4 font-bold">g</div>
                </div>
                
                <div class="grid grid-cols-5 gap-1 text-[10px] text-gray-400 mb-2 font-mono opacity-80">
                    <div class="bg-gray-800 p-1 rounded text-center border border-gray-700">n:<span id="hp-n" class="text-white ml-1">0</span></div>
                    <div class="bg-gray-800 p-1 rounded text-center border border-gray-700">i:<span id="hp-i" class="text-white ml-1">0</span></div>
                    <div class="bg-gray-800 p-1 rounded text-center border border-gray-700">PV:<span id="hp-pv" class="text-white ml-1">0</span></div>
                    <div class="bg-gray-800 p-1 rounded text-center border border-gray-700">PMT:<span id="hp-pmt" class="text-white ml-1">0</span></div>
                    <div class="bg-gray-800 p-1 rounded text-center border border-gray-700">FV:<span id="hp-fv" class="text-white ml-1">0</span></div>
                </div>
                
                <div class="grid grid-cols-5 gap-2 select-none">
                    <button onclick="App.tools['hp12c-calc'].action('n')" class="bg-[#333] border-b-4 border-black active:border-b-0 hover:bg-[#444] text-white text-xs py-3 rounded font-bold shadow">n</button>
                    <button onclick="App.tools['hp12c-calc'].action('i')" class="bg-[#333] border-b-4 border-black active:border-b-0 hover:bg-[#444] text-white text-xs py-3 rounded font-bold shadow">i</button>
                    <button onclick="App.tools['hp12c-calc'].action('PV')" class="bg-[#333] border-b-4 border-black active:border-b-0 hover:bg-[#444] text-white text-xs py-3 rounded font-bold shadow">PV</button>
                    <button onclick="App.tools['hp12c-calc'].action('PMT')" class="bg-[#333] border-b-4 border-black active:border-b-0 hover:bg-[#444] text-white text-xs py-3 rounded font-bold shadow">PMT</button>
                    <button onclick="App.tools['hp12c-calc'].action('FV')" class="bg-[#333] border-b-4 border-black active:border-b-0 hover:bg-[#444] text-white text-xs py-3 rounded font-bold shadow">FV</button>
                    
                    <button onclick="App.tools['hp12c-calc'].action('CHS')" class="bg-[#333] border-b-4 border-black active:border-b-0 text-blue-300 text-xs py-3 rounded font-bold shadow">CHS</button>
                    <button onclick="App.tools['hp12c-calc'].action('7')" class="bg-[#e0e0e0] border-b-4 border-gray-500 active:border-b-0 text-black py-3 rounded font-bold shadow text-lg">7</button>
                    <button onclick="App.tools['hp12c-calc'].action('8')" class="bg-[#e0e0e0] border-b-4 border-gray-500 active:border-b-0 text-black py-3 rounded font-bold shadow text-lg">8</button>
                    <button onclick="App.tools['hp12c-calc'].action('9')" class="bg-[#e0e0e0] border-b-4 border-gray-500 active:border-b-0 text-black py-3 rounded font-bold shadow text-lg">9</button>
                    <button onclick="App.tools['hp12c-calc'].action('/')" class="bg-[#333] border-b-4 border-black active:border-b-0 text-white py-3 rounded font-bold shadow text-lg">÷</button>
                    
                    <button onclick="App.tools['hp12c-calc'].action('1/x')" class="bg-[#333] border-b-4 border-black active:border-b-0 text-white text-xs py-3 rounded font-bold shadow">1/x</button>
                    <button onclick="App.tools['hp12c-calc'].action('4')" class="bg-[#e0e0e0] border-b-4 border-gray-500 active:border-b-0 text-black py-3 rounded font-bold shadow text-lg">4</button>
                    <button onclick="App.tools['hp12c-calc'].action('5')" class="bg-[#e0e0e0] border-b-4 border-gray-500 active:border-b-0 text-black py-3 rounded font-bold shadow text-lg">5</button>
                    <button onclick="App.tools['hp12c-calc'].action('6')" class="bg-[#e0e0e0] border-b-4 border-gray-500 active:border-b-0 text-black py-3 rounded font-bold shadow text-lg">6</button>
                    <button onclick="App.tools['hp12c-calc'].action('*')" class="bg-[#333] border-b-4 border-black active:border-b-0 text-white py-3 rounded font-bold shadow text-lg">×</button>
                    
                    <button onclick="App.tools['hp12c-calc'].action('%T')" class="bg-[#333] border-b-4 border-black active:border-b-0 text-white text-xs py-3 rounded font-bold shadow">%T</button>
                    <button onclick="App.tools['hp12c-calc'].action('1')" class="bg-[#e0e0e0] border-b-4 border-gray-500 active:border-b-0 text-black py-3 rounded font-bold shadow text-lg">1</button>
                    <button onclick="App.tools['hp12c-calc'].action('2')" class="bg-[#e0e0e0] border-b-4 border-gray-500 active:border-b-0 text-black py-3 rounded font-bold shadow text-lg">2</button>
                    <button onclick="App.tools['hp12c-calc'].action('3')" class="bg-[#e0e0e0] border-b-4 border-gray-500 active:border-b-0 text-black py-3 rounded font-bold shadow text-lg">3</button>
                    <button onclick="App.tools['hp12c-calc'].action('-')" class="bg-[#333] border-b-4 border-black active:border-b-0 text-white py-3 rounded font-bold shadow text-lg">−</button>
                    
                    <button onclick="App.tools['hp12c-calc'].action('CLx')" class="bg-[#333] border-b-4 border-black active:border-b-0 text-orange-400 text-xs py-3 rounded font-bold shadow">CLx</button>
                    <button onclick="App.tools['hp12c-calc'].action('0')" class="bg-[#e0e0e0] border-b-4 border-gray-500 active:border-b-0 text-black py-3 rounded font-bold shadow text-lg">0</button>
                    <button onclick="App.tools['hp12c-calc'].action('.')" class="bg-[#e0e0e0] border-b-4 border-gray-500 active:border-b-0 text-black py-3 rounded font-bold shadow text-lg">.</button>
                    <button onclick="App.tools['hp12c-calc'].action('ENTER')" class="bg-[#333] border-b-4 border-black active:border-b-0 text-white text-xs py-3 rounded font-bold shadow">ENTER</button>
                    <button onclick="App.tools['hp12c-calc'].action('+')" class="bg-[#333] border-b-4 border-black active:border-b-0 text-white py-3 rounded font-bold shadow text-lg">+</button>
                </div>
            </div>
        `,

                action: function(key) {
                        const tool = App.tools['hp12c-calc'];
                        const s = tool.state;

                        // Tratamento de Números e Ponto
                        if (!isNaN(key) || key === '.') {
                                if (key === '.' && s.input.includes('.')) return;

                                if (!s.entering) {
                                        s.input = key;
                                        s.entering = true;
                                        // Ao começar digitar, o valor sobe para X visualmente (embora a lógica do ENTER já tenha cuidado do stack)
                                } else {
                                        s.input += key;
                                }
                                s.stack[3] = parseFloat(s.input) || 0;
                        }
                        // ENTER: Copia X para Y, Y para Z, Z para T
                        else if (key === 'ENTER') {
                                s.stack[0] = s.stack[1]; // T = Z
                                s.stack[1] = s.stack[2]; // Z = Y
                                s.stack[2] = s.stack[3]; // Y = X
                                // X permanece, mas o próximo número irá sobrescrever (entering = false)
                                s.entering = false;
                                s.input = s.stack[3].toString();
                        }
                        // Operações Básicas (+, -, *, /)
                        else if (['+', '-', '*', '/'].includes(key)) {
                                const x = s.stack[3];
                                const y = s.stack[2];
                                let res = 0;

                                if (key === '+') res = y + x;
                                else if (key === '-') res = y - x;
                                else if (key === '*') res = y * x;
                                else if (key === '/') res = x !== 0 ? y / x : 0;

                                // Drop stack
                                s.stack[3] = res; // X = res
                                s.stack[2] = s.stack[1]; // Y = Z
                                s.stack[1] = s.stack[0]; // Z = T
                                // T mantém valor anterior

                                s.entering = false;
                                s.input = res.toString();
                        }
                        // Funções Matemáticas Simples
                        else if (key === '1/x') {
                                if (s.stack[3] !== 0) s.stack[3] = 1 / s.stack[3];
                                s.entering = false;
                        } else if (key === 'CHS') { // Change Sign
                                s.stack[3] = -s.stack[3];
                                if (s.entering) s.input = s.stack[3].toString();
                        } else if (key === 'CLx') { // Clear X
                                s.stack[3] = 0;
                                s.input = '0';
                                s.entering = false;
                        } else if (key === '%T') { // % Total
                                const total = s.stack[2];
                                const part = s.stack[3];
                                s.stack[3] = (part / total) * 100;
                                s.entering = false;
                        }
                        // Memória Financeira (Armazenamento)
                        else if (['n', 'i', 'PV', 'PMT', 'FV'].includes(key)) {
                                s.memory[key] = s.stack[3];
                                s.entering = false; // Preparar para novo input
                        }

                        // Atualiza display
                        tool.updateDisplay();
                },

                updateDisplay: function() {
                        const tool = App.tools['hp12c-calc'];
                        const s = tool.state;

                        // Formatação estilo display (2 casas decimais, com vírgulas)
                        const fmt = (num) => num.toLocaleString('en-US', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2
                        });

                        document.getElementById('hp-display').innerText = fmt(s.stack[3]);

                        // Atualiza debug visual
                        ['n', 'i', 'PV', 'PMT', 'FV'].forEach(k => {
                                const el = document.getElementById('hp-' + k.toLowerCase());
                                if (el) el.innerText = s.memory[k];
                        });
                }
        });

        // ==========================================
        // 14. TEXT TOOLS (Missing Implementations)
        // ==========================================

        App.register('case-converter', {
                id: 'case-converter',
                functional: true,
                name: 'Case Converter',
                category: 'text',
                categoryName: 'Text Utils',
                render: () => `
            <textarea id="cc-input" class="border border-gray-300 p-2 w-full h-32 rounded mb-2" placeholder="Enter text..."></textarea>
            <div class="grid grid-cols-3 gap-2 mb-2">
                <button onclick="App.tools['case-converter'].act('upper')" class="bg-blue-600 text-white text-xs py-1 rounded">UPPER</button>
                <button onclick="App.tools['case-converter'].act('lower')" class="bg-blue-600 text-white text-xs py-1 rounded">lower</button>
                <button onclick="App.tools['case-converter'].act('title')" class="bg-blue-600 text-white text-xs py-1 rounded">Title Case</button>
                <button onclick="App.tools['case-converter'].act('camel')" class="bg-blue-600 text-white text-xs py-1 rounded">camelCase</button>
                <button onclick="App.tools['case-converter'].act('snake')" class="bg-blue-600 text-white text-xs py-1 rounded">snake_case</button>
                <button onclick="App.tools['case-converter'].act('toggle')" class="bg-blue-600 text-white text-xs py-1 rounded">tOGGLE</button>
            </div>
            <textarea id="cc-out" class="border border-gray-300 p-2 w-full h-32 rounded bg-gray-50" readonly></textarea>
        `,
                act: (type) => {
                        const txt = document.getElementById('cc-input').value;
                        let res = '';
                        if (type === 'upper') res = txt.toUpperCase();
                        else if (type === 'lower') res = txt.toLowerCase();
                        else if (type === 'title') res = txt.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
                        else if (type === 'toggle') res = txt.split('').map(c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join('');
                        else if (type === 'camel') res = txt.toLowerCase().replace(/[^a-zA-Z0-9]+(.)/g, (m, c) => c.toUpperCase());
                        else if (type === 'snake') res = txt.match(/[A-Z]{2,}(?=[A-Z][a-z]+[0-9]*|\b)|[A-Z]?[a-z]+[0-9]*|[A-Z]|[0-9]+/g).map(x => x.toLowerCase()).join('_');
                        document.getElementById('cc-out').value = res;
                }
        });

        App.register('dedup-lines', {
                id: 'dedup-lines',
                functional: true,
                name: 'Remove Duplicates',
                category: 'text',
                categoryName: 'Text Utils',
                render: () => `
            <textarea id="dd-in" class="border p-2 w-full h-40 mb-2" placeholder="Paste list..."></textarea>
            <button onclick="App.tools['dedup-lines'].run()" class="bg-blue-600 text-white px-4 py-1 rounded w-full mb-2">Remove Duplicates</button>
            <div id="dd-stat" class="text-xs text-gray-500 mb-1"></div>
            <textarea id="dd-out" class="border p-2 w-full h-40 bg-gray-50" readonly></textarea>
        `,
                run: () => {
                        const lines = document.getElementById('dd-in').value.split('\n');
                        const unique = [...new Set(lines)];
                        document.getElementById('dd-stat').innerText = `Original: ${lines.length} | Unique: ${unique.length} | Removed: ${lines.length - unique.length}`;
                        document.getElementById('dd-out').value = unique.join('\n');
                }
        });

        App.register('lorem-ipsum', {
                id: 'lorem-ipsum',
                functional: true,
                name: 'Lorem Ipsum Gen',
                category: 'text',
                categoryName: 'Text Utils',
                render: () => `
            <div class="flex gap-2 mb-2">
                <input id="li-num" type="number" value="3" class="border p-1 w-16">
                <select id="li-type" class="border p-1 w-full"><option value="p">Paragraphs</option><option value="s">Sentences</option><option value="w">Words</option></select>
            </div>
            <button onclick="App.tools['lorem-ipsum'].run()" class="bg-blue-600 text-white px-4 py-1 rounded w-full mb-2">Generate</button>
            <textarea id="li-out" class="border p-2 w-full h-48 bg-gray-50"></textarea>
        `,
                run: () => {
                        const num = parseInt(document.getElementById('li-num').value);
                        const type = document.getElementById('li-type').value;
                        const words = "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua".split(' ');
                        let res = [];

                        const genSent = () => {
                                let s = [];
                                for (let i = 0; i < Math.random() * 10 + 5; i++) s.push(words[Math.floor(Math.random() * words.length)]);
                                return s.join(' ') + '.';
                        };

                        if (type === 'w') {
                                for (let i = 0; i < num; i++) res.push(words[Math.floor(Math.random() * words.length)]);
                                document.getElementById('li-out').value = res.join(' ');
                        } else if (type === 's') {
                                for (let i = 0; i < num; i++) res.push(genSent());
                                document.getElementById('li-out').value = res.map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
                        } else {
                                for (let i = 0; i < num; i++) {
                                        let p = [];
                                        for (let j = 0; j < Math.random() * 4 + 3; j++) p.push(genSent());
                                        res.push(p.map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' '));
                                }
                                document.getElementById('li-out').value = res.join('\n\n');
                        }
                }
        });

        // ==========================================
        // 15. PLACEHOLDERS & MISSING TOOLS
        // ==========================================

        Object.keys(App.tools).forEach(key => {
                const tool = App.tools[key];

                // Se a ferramenta foi registrada, mas NÃO tem função visual (render)
                if (!tool.render) {
                        // Define como não-funcional
                        tool.functional = false;

                        // Injeta o HTML padrão de erro/placeholder
                        tool.render = () => `
                <div class="p-4 text-center border border-dashed border-gray-400 font-mono text-xs">
                    <div class="font-bold text-red-500 mb-1">Error 404: Not Implemented</div>
                    Module '${tool.name}' (${tool.id}) is registered but has no interface.<br>
                    <span class="text-gray-400">Category: ${tool.categoryName || tool.category}</span>
                </div>
            `;

                        console.log(`[Auto-Placeholder] Generated for: ${tool.id}`);
                }
        });

        // Ferramentas de sistema (Padding extra opcional para testes, se quiser manter)
        // Se não quiser, pode apagar este bloco for abaixo.
        for (let i = 1; i <= 3; i++) {
                const sysId = `sys-tool-${i}`;
                if (!App.tools[sysId]) {
                        App.register(sysId, {
                                id: sysId,
                                name: `System Tool ${i}`,
                                category: 'sys',
                                categoryName: 'System'
                                // Sem render -> O script acima vai pegar e preencher!
                        });
                }
        }

        // Re-executar a verificação para pegar as ferramentas de sistema recém criadas
        // (Apenas necessário se você manteve o loop for acima)
        if (App.tools['sys-tool-1'] && !App.tools['sys-tool-1'].render) {
                Object.values(App.tools).forEach(t => {
                        if (!t.render) t.render = () => 'System Placeholder';
                });
        }
};
