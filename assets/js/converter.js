(function () {
  'use strict';

  const data = window.kivfcConverterData || {};
  const strings = Object.assign(
    {
      imageMode: 'Images',
      videoMode: 'Videos',
      queue: 'Queue',
      results: 'Results',
      output: 'Output',
      chooseFiles: 'Choose Files',
      download: 'Download',
      clear: 'Clear',
      convertImages: 'Convert Images',
      convertVideos: 'Convert Videos',
      convertedAt: 'Converted at',
      lastConverted: 'Last converted:',
      noFilesConverted: 'No files were converted. Check the file list for errors.',
      unsupportedVideo: 'This browser does not support the selected video output format.',
      videoAudioNotice: 'Video conversion is browser-based and exports silent video for compatibility.',
      watermarkLogoError: 'Choose an image file for the watermark logo.',
    },
    data.strings || {},
  );

  const imageFormats = [
    { value: 'webp', label: 'WebP', extension: 'webp', mime: 'image/webp', quality: true },
    { value: 'jpeg', label: 'JPEG', extension: 'jpg', mime: 'image/jpeg', quality: true },
    { value: 'png', label: 'PNG', extension: 'png', mime: 'image/png', quality: false },
    { value: 'avif', label: 'AVIF', extension: 'avif', mime: 'image/avif', quality: true },
  ];

  const videoFormats = [
    { value: 'webm', label: 'WebM', extension: 'webm' },
    { value: 'mp4', label: 'MP4', extension: 'mp4' },
  ];

  const watermarkPositions = [
    { value: 'center-center', label: 'Center center' },
    { value: 'center-top', label: 'Center top' },
    { value: 'center-left', label: 'Center left' },
    { value: 'center-right', label: 'Center right' },
    { value: 'bottom-center', label: 'Bottom center' },
    { value: 'bottom-right', label: 'Bottom right' },
    { value: 'bottom-left', label: 'Bottom left' },
    { value: 'top-left', label: 'Top left' },
    { value: 'top-right', label: 'Top right' },
  ];

  const watermarkBackdrops = [
    { value: 'none', label: 'No overlay' },
    { value: 'dark', label: 'Dark overlay' },
    { value: 'light', label: 'Light overlay' },
  ];

  const defaults = {
    imageFormat: 'webp',
    videoFormat: 'webm',
    quality: 0.9,
    maxWidth: '',
    maxHeight: '',
    keepAspect: true,
    filePrefix: 'converted_',
    videoMaxWidth: '1280',
    watermarkEnabled: false,
    watermarkMode: 'text',
    watermarkText: 'Khawaja Abdul Rehman',
    watermarkFontSize: '48',
    watermarkLogoSize: '160',
    watermarkPosition: 'bottom-right',
    watermarkColor: '#ffffff',
    watermarkWeight: '700',
    watermarkBackdrop: 'dark',
    watermarkOpacity: 0.82,
  };

  class KivfcConverter {
    constructor(root) {
      this.root = root;
      this.mode = root.dataset.defaultMode === 'video' ? 'video' : 'image';
      this.settings = Object.assign({}, defaults);
      this.files = [];
      this.results = [];
      this.notice = '';
      this.progress = { label: 'Waiting', current: 0, total: 0, percent: 0 };
      this.isWorking = false;
      this.watermarkLogo = null;
      this.render();
    }

    render() {
      this.root.innerHTML = `
        <div class="kivfc-shell">
          <div class="kivfc-modebar" role="tablist" aria-label="Converter mode">
            <button type="button" class="${this.mode === 'image' ? 'is-active' : ''}" data-mode="image" role="tab" aria-selected="${this.mode === 'image'}">${escapeHtml(strings.imageMode)}</button>
            <button type="button" class="${this.mode === 'video' ? 'is-active' : ''}" data-mode="video" role="tab" aria-selected="${this.mode === 'video'}">${escapeHtml(strings.videoMode)}</button>
          </div>

          ${this.notice ? `<div class="kivfc-notice">${escapeHtml(this.notice)}</div>` : ''}

          <div class="kivfc-grid">
            <section class="kivfc-panel">
              <div class="kivfc-panel-heading">
                <span>${escapeHtml(strings.queue)}</span>
                <strong>${this.files.length} file${this.files.length === 1 ? '' : 's'} selected</strong>
              </div>
              ${this.renderDropzone()}
              ${this.renderQueue()}
            </section>

            <section class="kivfc-panel">
              <div class="kivfc-panel-heading">
                <span>${escapeHtml(strings.output)}</span>
                <strong>Conversion settings</strong>
              </div>
              ${this.renderSettings()}
              <div class="kivfc-actions">
                <button class="kivfc-primary" type="button" data-action="convert" ${this.isWorking || this.files.length === 0 ? 'disabled' : ''}>
                  ${escapeHtml(this.mode === 'image' ? strings.convertImages : strings.convertVideos)}
                </button>
                <button class="kivfc-secondary" type="button" data-action="clear" ${this.isWorking || this.files.length === 0 ? 'disabled' : ''}>${escapeHtml(strings.clear)}</button>
              </div>
            </section>
          </div>

          ${this.renderProgress()}
          ${this.renderResults()}
        </div>
      `;

      this.bindEvents();
    }

    renderDropzone() {
      const accept = this.mode === 'image' ? 'image/*' : 'video/*';
      const description = this.mode === 'image'
        ? `PNG, JPG, WebP, AVIF up to ${Number(data.maxImageFiles) || 100} images`
        : `WebM or MP4 output where supported by the visitor browser`;

      return `
        <div class="kivfc-dropzone" data-action="choose">
          <input class="kivfc-file-input" type="file" accept="${accept}" multiple hidden>
          <div class="kivfc-folder" aria-hidden="true"></div>
          <strong>Drop files here or click to upload</strong>
          <span>${escapeHtml(description)}</span>
          <button type="button" class="kivfc-secondary">${escapeHtml(strings.chooseFiles)}</button>
        </div>
      `;
    }

    renderQueue() {
      if (this.files.length === 0) {
        return '<div class="kivfc-empty">No files selected.</div>';
      }

      return `
        <div class="kivfc-file-list">
          ${this.files.map((item) => this.renderFileRow(item)).join('')}
        </div>
      `;
    }

    renderFileRow(item) {
      const status = item.error ? item.error : item.status;
      const preview = this.mode === 'image'
        ? `<img src="${item.previewUrl}" alt="">`
        : `<video src="${item.previewUrl}" muted playsinline></video>`;

      return `
        <article class="kivfc-file-row">
          ${preview}
          <div>
            <strong title="${escapeHtml(item.file.name)}">${escapeHtml(item.file.name)}</strong>
            <span>${formatBytes(item.file.size)}</span>
            <em class="kivfc-status kivfc-status--${escapeHtml(item.status)}">${escapeHtml(status)}</em>
          </div>
          <button type="button" class="kivfc-icon-button" data-remove-file="${item.id}" aria-label="Remove file">×</button>
        </article>
      `;
    }

    renderSettings() {
      if (this.mode === 'video') {
        return this.renderVideoSettings();
      }

      return `
        <div class="kivfc-controls">
          <label>
            <span>Format</span>
            <select data-setting="imageFormat" ${this.isWorking ? 'disabled' : ''}>
              ${renderOptions(imageFormats, this.settings.imageFormat)}
            </select>
          </label>
          ${this.renderQualityControl()}
          <label>
            <span>Max width</span>
            <input type="number" min="1" placeholder="Original" value="${escapeHtml(this.settings.maxWidth)}" data-setting="maxWidth" ${this.isWorking ? 'disabled' : ''}>
          </label>
          <label>
            <span>Max height</span>
            <input type="number" min="1" placeholder="Original" value="${escapeHtml(this.settings.maxHeight)}" data-setting="maxHeight" ${this.isWorking ? 'disabled' : ''}>
          </label>
          <label class="kivfc-check">
            <input type="checkbox" data-setting="keepAspect" ${this.settings.keepAspect ? 'checked' : ''} ${this.isWorking ? 'disabled' : ''}>
            <span>Maintain aspect ratio</span>
          </label>
          <label>
            <span>File prefix</span>
            <input type="text" value="${escapeHtml(this.settings.filePrefix)}" data-setting="filePrefix" ${this.isWorking ? 'disabled' : ''}>
          </label>
          ${this.renderWatermarkSettings()}
        </div>
      `;
    }

    renderVideoSettings() {
      return `
        <div class="kivfc-controls">
          <label>
            <span>Format</span>
            <select data-setting="videoFormat" ${this.isWorking ? 'disabled' : ''}>
              ${renderOptions(videoFormats, this.settings.videoFormat)}
            </select>
          </label>
          ${this.renderQualityControl()}
          <label>
            <span>Max video width</span>
            <input type="number" min="1" placeholder="Original" value="${escapeHtml(this.settings.videoMaxWidth)}" data-setting="videoMaxWidth" ${this.isWorking ? 'disabled' : ''}>
          </label>
          <label>
            <span>File prefix</span>
            <input type="text" value="${escapeHtml(this.settings.filePrefix)}" data-setting="filePrefix" ${this.isWorking ? 'disabled' : ''}>
          </label>
          <p class="kivfc-help">${escapeHtml(strings.videoAudioNotice)}</p>
        </div>
      `;
    }

    renderQualityControl() {
      return `
        <label>
          <span>Quality: ${Math.round(Number(this.settings.quality) * 100)}%</span>
          <input type="range" min="0.1" max="1" step="0.05" value="${this.settings.quality}" data-setting="quality" ${this.isWorking ? 'disabled' : ''}>
        </label>
      `;
    }

    renderWatermarkSettings() {
      const disabled = this.isWorking || !this.settings.watermarkEnabled;

      return `
        <div class="kivfc-watermark">
          <div class="kivfc-watermark-heading">
            <span>Watermark</span>
            <strong>Image watermark</strong>
          </div>
          <label class="kivfc-check">
            <input type="checkbox" data-setting="watermarkEnabled" ${this.settings.watermarkEnabled ? 'checked' : ''} ${this.isWorking ? 'disabled' : ''}>
            <span>Add watermark to converted images</span>
          </label>
          <div class="kivfc-controls kivfc-controls--nested">
            <label>
              <span>Watermark type</span>
              <select data-setting="watermarkMode" ${disabled ? 'disabled' : ''}>
                <option value="text" ${this.settings.watermarkMode === 'text' ? 'selected' : ''}>Text</option>
                <option value="image" ${this.settings.watermarkMode === 'image' ? 'selected' : ''}>Logo / image</option>
              </select>
            </label>
            <label>
              <span>Position</span>
              <select data-setting="watermarkPosition" ${disabled ? 'disabled' : ''}>
                ${renderOptions(watermarkPositions, this.settings.watermarkPosition)}
              </select>
            </label>
            ${this.settings.watermarkMode === 'image' ? this.renderLogoWatermark(disabled) : this.renderTextWatermark(disabled)}
            <label>
              <span>Overlay style</span>
              <select data-setting="watermarkBackdrop" ${disabled ? 'disabled' : ''}>
                ${renderOptions(watermarkBackdrops, this.settings.watermarkBackdrop)}
              </select>
            </label>
            <label>
              <span>Opacity: ${Math.round(Number(this.settings.watermarkOpacity) * 100)}%</span>
              <input type="range" min="0.1" max="1" step="0.05" value="${this.settings.watermarkOpacity}" data-setting="watermarkOpacity" ${disabled ? 'disabled' : ''}>
            </label>
          </div>
        </div>
      `;
    }

    renderTextWatermark(disabled) {
      return `
        <label class="kivfc-wide">
          <span>Watermark text</span>
          <input type="text" value="${escapeHtml(this.settings.watermarkText)}" data-setting="watermarkText" ${disabled ? 'disabled' : ''}>
        </label>
        <label>
          <span>Font size (px)</span>
          <input type="number" min="8" max="500" value="${escapeHtml(this.settings.watermarkFontSize)}" data-setting="watermarkFontSize" ${disabled ? 'disabled' : ''}>
        </label>
        <label>
          <span>Boldness</span>
          <select data-setting="watermarkWeight" ${disabled ? 'disabled' : ''}>
            <option value="300" ${this.settings.watermarkWeight === '300' ? 'selected' : ''}>Light</option>
            <option value="400" ${this.settings.watermarkWeight === '400' ? 'selected' : ''}>Regular</option>
            <option value="600" ${this.settings.watermarkWeight === '600' ? 'selected' : ''}>Semi bold</option>
            <option value="700" ${this.settings.watermarkWeight === '700' ? 'selected' : ''}>Bold</option>
            <option value="800" ${this.settings.watermarkWeight === '800' ? 'selected' : ''}>Extra bold</option>
            <option value="900" ${this.settings.watermarkWeight === '900' ? 'selected' : ''}>Black</option>
          </select>
        </label>
        <label>
          <span>Text color</span>
          <input type="color" value="${escapeHtml(this.settings.watermarkColor)}" data-setting="watermarkColor" ${disabled ? 'disabled' : ''}>
        </label>
      `;
    }

    renderLogoWatermark(disabled) {
      return `
        <label>
          <span>Logo size (px)</span>
          <input type="number" min="24" max="1200" value="${escapeHtml(this.settings.watermarkLogoSize)}" data-setting="watermarkLogoSize" ${disabled ? 'disabled' : ''}>
        </label>
        <div class="kivfc-logo-field">
          <input class="kivfc-logo-input" type="file" accept="image/*" hidden>
          <button type="button" class="kivfc-secondary" data-action="choose-logo" ${disabled ? 'disabled' : ''}>Choose Logo</button>
          ${this.watermarkLogo ? `<img src="${this.watermarkLogo.previewUrl}" alt=""><button type="button" class="kivfc-icon-button" data-action="remove-logo" aria-label="Remove logo">×</button>` : '<span>No logo selected</span>'}
        </div>
      `;
    }

    renderProgress() {
      if (!this.isWorking && this.progress.percent === 0) {
        return '';
      }

      return `
        <section class="kivfc-progress">
          <div>
            <strong>${escapeHtml(this.progress.label)}</strong>
            <span>${this.progress.current} / ${this.progress.total}</span>
          </div>
          <div class="kivfc-progress-track"><span style="width: ${this.progress.percent}%"></span></div>
        </section>
      `;
    }

    renderResults() {
      if (this.results.length === 0) {
        return '';
      }

      const original = this.results.reduce((total, result) => total + result.originalSize, 0);
      const converted = this.results.reduce((total, result) => total + result.convertedSize, 0);
      const saved = original > 0 ? ((original - converted) / original) * 100 : 0;
      const latest = this.results.reduce((max, result) => Math.max(max, result.convertedAt), 0);

      return `
        <section class="kivfc-results">
          <div class="kivfc-results-heading">
            <div>
              <span>${escapeHtml(strings.results)}</span>
              <strong>Conversion results</strong>
            </div>
            <div class="kivfc-summary">
              ${formatBytes(original)} -&gt; ${formatBytes(converted)}
              <strong>${formatSaving(saved)}</strong>
              <span>${escapeHtml(strings.lastConverted)} ${formatClockTime(latest)}</span>
            </div>
          </div>
          <div class="kivfc-result-grid">
            ${this.results.map((result) => this.renderResultCard(result)).join('')}
          </div>
        </section>
      `;
    }

    renderResultCard(result) {
      const preview = result.previewType === 'image'
        ? `<img class="kivfc-result-preview" src="${result.url}" alt="">`
        : `<video class="kivfc-result-preview" src="${result.url}" controls></video>`;

      return `
        <article class="kivfc-result-card">
          ${preview}
          <div class="kivfc-result-info">
            <strong title="${escapeHtml(result.outputName)}">${escapeHtml(result.outputName)}</strong>
            <span title="${escapeHtml(result.sourceName)}">${escapeHtml(result.sourceName)}</span>
          </div>
          <div class="kivfc-result-stats">
            <span>${formatBytes(result.originalSize)}</span>
            <span>${formatBytes(result.convertedSize)}</span>
            <strong>${formatSaving(((result.originalSize - result.convertedSize) / result.originalSize) * 100)}</strong>
          </div>
          <div class="kivfc-result-time">
            <span>${escapeHtml(strings.convertedAt)}</span>
            <strong>${formatClockTime(result.convertedAt)}</strong>
          </div>
          <button type="button" class="kivfc-primary" data-download="${result.id}">${escapeHtml(strings.download)}</button>
        </article>
      `;
    }

    bindEvents() {
      this.root.querySelectorAll('[data-mode]').forEach((button) => {
        button.addEventListener('click', () => this.setMode(button.dataset.mode));
      });

      const dropzone = this.root.querySelector('.kivfc-dropzone');
      const fileInput = this.root.querySelector('.kivfc-file-input');
      if (dropzone && fileInput) {
        dropzone.addEventListener('click', (event) => {
          if (event.target !== fileInput) {
            fileInput.click();
          }
        });
        fileInput.addEventListener('change', () => {
          this.addFiles(fileInput.files);
          fileInput.value = '';
        });
        ['dragenter', 'dragover'].forEach((eventName) => {
          dropzone.addEventListener(eventName, (event) => {
            event.preventDefault();
            dropzone.classList.add('is-dragging');
          });
        });
        ['dragleave', 'drop'].forEach((eventName) => {
          dropzone.addEventListener(eventName, (event) => {
            event.preventDefault();
            dropzone.classList.remove('is-dragging');
          });
        });
        dropzone.addEventListener('drop', (event) => this.addFiles(event.dataTransfer.files));
      }

      this.root.querySelectorAll('[data-setting]').forEach((control) => {
        const eventName = control.tagName === 'SELECT' || control.type === 'checkbox' ? 'change' : 'input';
        control.addEventListener(eventName, () => this.updateSetting(control));
      });

      this.root.querySelectorAll('[data-remove-file]').forEach((button) => {
        button.addEventListener('click', () => this.removeFile(button.dataset.removeFile));
      });

      this.root.querySelectorAll('[data-download]').forEach((button) => {
        button.addEventListener('click', () => {
          const result = this.results.find((item) => item.id === button.dataset.download);
          if (result) {
            downloadBlob(result.blob, result.outputName);
          }
        });
      });

      const convertButton = this.root.querySelector('[data-action="convert"]');
      if (convertButton) {
        convertButton.addEventListener('click', () => this.convertAll());
      }

      const clearButton = this.root.querySelector('[data-action="clear"]');
      if (clearButton) {
        clearButton.addEventListener('click', () => this.clearFiles());
      }

      const logoButton = this.root.querySelector('[data-action="choose-logo"]');
      const logoInput = this.root.querySelector('.kivfc-logo-input');
      if (logoButton && logoInput) {
        logoButton.addEventListener('click', () => logoInput.click());
        logoInput.addEventListener('change', () => this.handleLogoInput(logoInput));
      }

      const removeLogo = this.root.querySelector('[data-action="remove-logo"]');
      if (removeLogo) {
        removeLogo.addEventListener('click', () => this.removeLogo());
      }
    }

    setMode(nextMode) {
      if (!['image', 'video'].includes(nextMode) || this.mode === nextMode || this.isWorking) {
        return;
      }

      this.mode = nextMode;
      this.clearFiles();
    }

    updateSetting(control) {
      const key = control.dataset.setting;
      if (!key) {
        return;
      }

      if (control.type === 'checkbox') {
        this.settings[key] = control.checked;
      } else if (key === 'quality' || key === 'watermarkOpacity') {
        this.settings[key] = Number(control.value);
      } else {
        this.settings[key] = control.value;
      }

      this.render();
    }

    addFiles(fileList) {
      if (!fileList || this.isWorking) {
        return;
      }

      const maxFiles = this.mode === 'image' ? Number(data.maxImageFiles) || 100 : Number(data.maxVideoFiles) || 20;
      const incoming = Array.from(fileList).filter((file) => {
        return this.mode === 'image' ? file.type.startsWith('image/') : file.type.startsWith('video/');
      });
      const space = Math.max(0, maxFiles - this.files.length);

      incoming.slice(0, space).forEach((file) => {
        this.files.push({
          id: makeId(),
          file,
          previewUrl: URL.createObjectURL(file),
          status: 'ready',
          error: '',
        });
      });

      this.notice = '';
      this.render();
    }

    removeFile(id) {
      const file = this.files.find((item) => item.id === id);
      if (file) {
        URL.revokeObjectURL(file.previewUrl);
      }
      this.files = this.files.filter((item) => item.id !== id);
      this.render();
    }

    clearFiles() {
      this.files.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      this.results.forEach((item) => URL.revokeObjectURL(item.url));
      this.files = [];
      this.results = [];
      this.notice = '';
      this.progress = { label: 'Waiting', current: 0, total: 0, percent: 0 };
      this.render();
    }

    handleLogoInput(input) {
      const file = input.files && input.files[0];
      input.value = '';

      if (!file) {
        return;
      }

      if (!file.type.startsWith('image/')) {
        this.notice = strings.watermarkLogoError;
        this.render();
        return;
      }

      this.removeLogo(false);
      this.watermarkLogo = {
        file,
        previewUrl: URL.createObjectURL(file),
      };
      this.settings.watermarkMode = 'image';
      this.settings.watermarkEnabled = true;
      this.render();
    }

    removeLogo(shouldRender = true) {
      if (this.watermarkLogo) {
        URL.revokeObjectURL(this.watermarkLogo.previewUrl);
      }
      this.watermarkLogo = null;
      if (shouldRender) {
        this.render();
      }
    }

    async convertAll() {
      if (this.isWorking || this.files.length === 0) {
        return;
      }

      this.results.forEach((item) => URL.revokeObjectURL(item.url));
      this.results = [];
      this.notice = '';
      this.isWorking = true;
      this.progress = { label: 'Starting', current: 0, total: this.files.length, percent: 0 };
      this.files = this.files.map((item) => Object.assign({}, item, { status: 'ready', error: '' }));
      this.render();

      const converted = [];

      for (let index = 0; index < this.files.length; index += 1) {
        const item = this.files[index];
        item.status = 'working';
        this.progress = { label: 'Converting', current: index, total: this.files.length, percent: Math.round((index / this.files.length) * 100) };
        this.render();

        try {
          const result = this.mode === 'image'
            ? await this.convertImage(item)
            : await this.convertVideo(item, index);
          item.status = 'done';
          converted.push(result);
        } catch (error) {
          item.status = 'failed';
          item.error = getErrorMessage(error);
        }

        this.progress = {
          label: index + 1 === this.files.length ? 'Complete' : 'Converting',
          current: index + 1,
          total: this.files.length,
          percent: Math.round(((index + 1) / this.files.length) * 100),
        };
        this.render();
      }

      this.results = converted;
      this.isWorking = false;
      this.notice = converted.length === 0 ? strings.noFilesConverted : '';
      this.render();
    }

    async convertImage(item) {
      const format = imageFormats.find((entry) => entry.value === this.settings.imageFormat) || imageFormats[0];
      const image = await loadImage(item.file);
      const size = calculateImageSize(
        image.naturalWidth,
        image.naturalHeight,
        parsePositiveNumber(this.settings.maxWidth),
        parsePositiveNumber(this.settings.maxHeight),
        this.settings.keepAspect,
      );

      const canvas = document.createElement('canvas');
      canvas.width = size.width;
      canvas.height = size.height;
      const context = canvas.getContext('2d');
      if (!context) {
        throw new Error('Canvas rendering is not available in this browser.');
      }

      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';

      if (format.mime === 'image/jpeg') {
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
      }

      context.drawImage(image, 0, 0, size.width, size.height);
      await this.applyImageWatermark(context, canvas.width, canvas.height);

      const blob = await canvasToBlob(canvas, format.mime, format.quality ? Number(this.settings.quality) : undefined);
      if (!blob || (blob.type && blob.type !== format.mime && format.value !== 'png')) {
        throw new Error(`${format.label} output is not supported by this browser.`);
      }

      const outputName = buildOutputName(this.settings.filePrefix, item.file.name, format.extension);
      return {
        id: makeId(),
        sourceName: item.file.name,
        outputName,
        originalSize: item.file.size,
        convertedSize: blob.size,
        convertedAt: Date.now(),
        blob,
        url: URL.createObjectURL(blob),
        previewType: 'image',
      };
    }

    async convertVideo(item, index) {
      const format = videoFormats.find((entry) => entry.value === this.settings.videoFormat) || videoFormats[0];
      const mimeType = getSupportedVideoMime(format.value);
      if (!mimeType) {
        throw new Error(strings.unsupportedVideo);
      }

      const maxWidth = parsePositiveNumber(this.settings.videoMaxWidth);
      const blob = await encodeVideoFromCanvas(
        item.file,
        mimeType,
        Number(this.settings.quality),
        maxWidth,
        (fileProgress) => {
          const percent = ((index + fileProgress) / this.files.length) * 100;
          this.progress = {
            label: 'Encoding video',
            current: index,
            total: this.files.length,
            percent: Math.min(99, Math.round(percent)),
          };
          this.render();
        },
      );
      const outputName = buildOutputName(this.settings.filePrefix, item.file.name, format.extension);

      return {
        id: makeId(),
        sourceName: item.file.name,
        outputName,
        originalSize: item.file.size,
        convertedSize: blob.size,
        convertedAt: Date.now(),
        blob,
        url: URL.createObjectURL(blob),
        previewType: 'video',
      };
    }

    async applyImageWatermark(context, canvasWidth, canvasHeight) {
      if (!this.settings.watermarkEnabled) {
        return;
      }

      if (this.settings.watermarkMode === 'image') {
        if (!this.watermarkLogo) {
          return;
        }
        const logo = await loadImage(this.watermarkLogo.file);
        this.drawLogoWatermark(context, canvasWidth, canvasHeight, logo);
        return;
      }

      const text = String(this.settings.watermarkText || '').trim();
      if (!text) {
        return;
      }

      this.drawTextWatermark(context, canvasWidth, canvasHeight, text);
    }

    drawTextWatermark(context, canvasWidth, canvasHeight, text) {
      let fontSize = clamp(parsePositiveNumber(this.settings.watermarkFontSize) || 48, 8, Math.max(canvasWidth, canvasHeight));
      const weight = String(clamp(Number(this.settings.watermarkWeight), 300, 900));
      const padding = getWatermarkPadding(canvasWidth, canvasHeight);
      const maxTextWidth = Math.max(20, canvasWidth - padding * 4);

      context.save();
      context.font = `${weight} ${fontSize}px Arial, sans-serif`;
      while (context.measureText(text).width > maxTextWidth && fontSize > 8) {
        fontSize -= 2;
        context.font = `${weight} ${fontSize}px Arial, sans-serif`;
      }

      const innerPadding = Math.max(8, Math.round(fontSize * 0.34));
      const lineHeight = Math.round(fontSize * 1.2);
      const boxWidth = Math.ceil(context.measureText(text).width) + innerPadding * 2;
      const boxHeight = lineHeight + innerPadding * 2;
      const point = calculateWatermarkPoint(canvasWidth, canvasHeight, boxWidth, boxHeight, this.settings.watermarkPosition, padding);

      drawWatermarkBackdrop(context, point.x, point.y, boxWidth, boxHeight, this.settings.watermarkBackdrop, fontSize);
      context.globalAlpha = clamp(Number(this.settings.watermarkOpacity), 0.1, 1);
      context.fillStyle = this.settings.watermarkColor || '#ffffff';
      context.textBaseline = 'middle';
      context.textAlign = 'left';
      context.shadowColor = 'rgb(0 0 0 / 0.36)';
      context.shadowBlur = Math.max(2, Math.round(fontSize * 0.08));
      context.shadowOffsetY = Math.max(1, Math.round(fontSize * 0.04));
      context.fillText(text, point.x + innerPadding, point.y + boxHeight / 2);
      context.restore();
    }

    drawLogoWatermark(context, canvasWidth, canvasHeight, logo) {
      const requestedSize = parsePositiveNumber(this.settings.watermarkLogoSize) || 160;
      const maxSize = Math.max(24, Math.round(Math.min(canvasWidth, canvasHeight) * 0.65));
      const targetWidth = clamp(requestedSize, 24, maxSize);
      const targetHeight = Math.max(1, Math.round(targetWidth * (logo.naturalHeight / logo.naturalWidth)));
      const padding = getWatermarkPadding(canvasWidth, canvasHeight);
      const innerPadding = Math.max(8, Math.round(targetWidth * 0.12));
      const boxWidth = targetWidth + innerPadding * 2;
      const boxHeight = targetHeight + innerPadding * 2;
      const point = calculateWatermarkPoint(canvasWidth, canvasHeight, boxWidth, boxHeight, this.settings.watermarkPosition, padding);

      context.save();
      drawWatermarkBackdrop(context, point.x, point.y, boxWidth, boxHeight, this.settings.watermarkBackdrop, targetWidth * 0.18);
      context.globalAlpha = clamp(Number(this.settings.watermarkOpacity), 0.1, 1);
      context.drawImage(logo, point.x + innerPadding, point.y + innerPadding, targetWidth, targetHeight);
      context.restore();
    }
  }

  async function encodeVideoFromCanvas(file, mimeType, quality, maxWidth, onProgress) {
    if (typeof MediaRecorder === 'undefined') {
      throw new Error(strings.unsupportedVideo);
    }

    const sourceUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.src = sourceUrl;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    try {
      await waitForEvent(video, 'loadedmetadata');
      if (!video.videoWidth || !video.videoHeight) {
        throw new Error('The video dimensions could not be read.');
      }

      const size = calculateVideoSize(video.videoWidth, video.videoHeight, maxWidth);
      const canvas = document.createElement('canvas');
      canvas.width = size.width;
      canvas.height = size.height;
      const context = canvas.getContext('2d');
      if (!context || typeof canvas.captureStream !== 'function') {
        throw new Error('This browser cannot record video from a canvas.');
      }

      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: quality >= 0.85 ? 3500000 : quality >= 0.7 ? 2200000 : 1200000,
      });
      const chunks = [];
      recorder.addEventListener('dataavailable', (event) => {
        if (event.data && event.data.size > 0) {
          chunks.push(event.data);
        }
      });

      const stopped = waitForEvent(recorder, 'stop');
      let frameId = 0;
      let drawing = true;
      const draw = () => {
        if (!drawing) {
          return;
        }

        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        if (Number.isFinite(video.duration) && video.duration > 0) {
          onProgress(Math.min(1, video.currentTime / video.duration));
        }
        frameId = requestAnimationFrame(draw);
      };

      recorder.start(250);
      await video.play();
      draw();
      await waitForEvent(video, 'ended');
      drawing = false;
      cancelAnimationFrame(frameId);
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      await stopped;
      stream.getTracks().forEach((track) => track.stop());

      if (chunks.length === 0) {
        throw new Error('The browser did not create a video output.');
      }

      onProgress(1);
      return new Blob(chunks, { type: mimeType });
    } finally {
      URL.revokeObjectURL(sourceUrl);
    }
  }

  function getSupportedVideoMime(format) {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
      return '';
    }

    const candidates = format === 'mp4'
      ? ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=h264', 'video/mp4']
      : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];

    return candidates.find((mimeType) => MediaRecorder.isTypeSupported(mimeType)) || '';
  }

  function calculateImageSize(width, height, maxWidth, maxHeight, keepAspect) {
    if (!keepAspect) {
      return {
        width: maxWidth || width,
        height: maxHeight || height,
      };
    }

    const widthRatio = maxWidth && width > maxWidth ? maxWidth / width : 1;
    const heightRatio = maxHeight && height > maxHeight ? maxHeight / height : 1;
    const ratio = Math.min(widthRatio, heightRatio);

    return {
      width: Math.max(1, Math.round(width * ratio)),
      height: Math.max(1, Math.round(height * ratio)),
    };
  }

  function calculateVideoSize(width, height, maxWidth) {
    const ratio = maxWidth && width > maxWidth ? maxWidth / width : 1;
    return {
      width: makeEven(Math.max(2, Math.round(width * ratio))),
      height: makeEven(Math.max(2, Math.round(height * ratio))),
    };
  }

  function makeEven(value) {
    return value % 2 === 0 ? value : value - 1;
  }

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('The image could not be decoded.'));
      };
      image.src = url;
    });
  }

  function canvasToBlob(canvas, mimeType, quality) {
    return new Promise((resolve) => {
      canvas.toBlob(resolve, mimeType, quality);
    });
  }

  function waitForEvent(target, eventName) {
    return new Promise((resolve, reject) => {
      const onEvent = (event) => {
        cleanup();
        resolve(event);
      };
      const onError = () => {
        cleanup();
        reject(new Error('The media file could not be read.'));
      };
      const cleanup = () => {
        target.removeEventListener(eventName, onEvent);
        target.removeEventListener('error', onError);
      };
      target.addEventListener(eventName, onEvent, { once: true });
      target.addEventListener('error', onError, { once: true });
    });
  }

  function getWatermarkPadding(width, height) {
    return Math.max(16, Math.round(Math.min(width, height) * 0.04));
  }

  function calculateWatermarkPoint(canvasWidth, canvasHeight, boxWidth, boxHeight, position, padding) {
    const horizontal = position.includes('left') ? 'left' : position.includes('right') ? 'right' : 'center';
    const vertical = position.includes('top') ? 'top' : position.includes('bottom') ? 'bottom' : 'center';
    const x = horizontal === 'left' ? padding : horizontal === 'right' ? canvasWidth - boxWidth - padding : (canvasWidth - boxWidth) / 2;
    const y = vertical === 'top' ? padding : vertical === 'bottom' ? canvasHeight - boxHeight - padding : (canvasHeight - boxHeight) / 2;

    return {
      x: Math.round(Math.max(padding, Math.min(canvasWidth - boxWidth - padding, x))),
      y: Math.round(Math.max(padding, Math.min(canvasHeight - boxHeight - padding, y))),
    };
  }

  function drawWatermarkBackdrop(context, x, y, width, height, backdrop, radiusBase) {
    if (backdrop === 'none') {
      return;
    }

    context.save();
    context.globalAlpha = 0.5;
    context.fillStyle = backdrop === 'dark' ? '#000000' : '#ffffff';
    drawRoundRect(context, x, y, width, height, Math.max(8, Math.round(radiusBase * 0.28)));
    context.fill();
    context.restore();
  }

  function drawRoundRect(context, x, y, width, height, radius) {
    const safeRadius = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + safeRadius, y);
    context.lineTo(x + width - safeRadius, y);
    context.quadraticCurveTo(x + width, y, x + width, y + safeRadius);
    context.lineTo(x + width, y + height - safeRadius);
    context.quadraticCurveTo(x + width, y + height, x + width - safeRadius, y + height);
    context.lineTo(x + safeRadius, y + height);
    context.quadraticCurveTo(x, y + height, x, y + height - safeRadius);
    context.lineTo(x, y + safeRadius);
    context.quadraticCurveTo(x, y, x + safeRadius, y);
    context.closePath();
  }

  function parsePositiveNumber(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : null;
  }

  function clamp(value, min, max) {
    if (!Number.isFinite(value)) {
      return min;
    }
    return Math.min(max, Math.max(min, value));
  }

  function buildOutputName(prefix, fileName, extension) {
    const baseName = fileName.replace(/\.[^/.]+$/, '') || 'converted';
    return `${prefix || ''}${baseName}.${extension}`;
  }

  function downloadBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  function formatBytes(bytes) {
    if (bytes === 0) {
      return '0 B';
    }
    const units = ['B', 'KB', 'MB', 'GB'];
    const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
  }

  function formatSaving(value) {
    if (!Number.isFinite(value)) {
      return '0% saved';
    }
    if (value < 0) {
      return `${Math.abs(value).toFixed(1)}% larger`;
    }
    return `${value.toFixed(1)}% saved`;
  }

  function formatClockTime(timestamp) {
    if (!Number.isFinite(timestamp) || timestamp <= 0) {
      return '--';
    }
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(timestamp)).toLowerCase();
  }

  function renderOptions(options, selectedValue) {
    return options.map((option) => {
      return `<option value="${escapeHtml(option.value)}" ${option.value === selectedValue ? 'selected' : ''}>${escapeHtml(option.label)}</option>`;
    }).join('');
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function getErrorMessage(error) {
    if (error && typeof error.message === 'string') {
      return error.message;
    }
    return 'Conversion failed.';
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-kivfc-converter]').forEach((root) => {
      if (!root.dataset.kivfcReady) {
        root.dataset.kivfcReady = 'true';
        new KivfcConverter(root);
      }
    });
  });
}());
