(function () {
  'use strict';

  const data = window.kivfcConverterData || {};
  const strings = Object.assign(
    {
      imageMode: 'Images',
      videoMode: 'Videos',
      selectImages: 'Select Images from Media Library',
      selectVideos: 'Select Videos from Media Library',
      selectLogo: 'Select Logo from Media Library',
      changeSelection: 'Change Selection',
      convertImages: 'Convert Images and Save',
      convertVideos: 'Convert Videos and Save',
      clear: 'Clear',
      convertedAt: 'Converted at',
      lastConverted: 'Last converted:',
      noSelection: 'Select media from the WordPress Media Library first.',
      noFilesConverted: 'No files were converted. Check the file list for errors.',
      unsupportedVideo: 'This browser does not support the selected video output format.',
      videoAudioNotice: 'Video conversion uses browser media APIs. Some browsers may export silent video or may not support MP4.',
      openAttachment: 'Open attachment',
      download: 'Download',
      savedToLibrary: 'Saved to Media Library',
      savingToLibrary: 'Saving to Media Library',
      conversionSettings: 'Conversion settings',
      selectedMedia: 'Selected Media',
      conversionResults: 'Conversion results',
      mediaLibraryOnly: 'This tool only uses files that already exist in your WordPress Media Library.',
      fetchError: 'The selected media file could not be read from your site.',
      uploadError: 'The converted file could not be saved to the Media Library.',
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
    watermarkColor: '#111827',
    watermarkWeight: '700',
    watermarkBackdrop: 'light',
    watermarkOpacity: 0.86,
  };

  class KivfcConverter {
    constructor(root) {
      this.root = root;
      this.mode = root.dataset.defaultMode === 'video' ? 'video' : 'image';
      this.settings = Object.assign({}, defaults);
      this.media = [];
      this.results = [];
      this.notice = '';
      this.progress = { label: 'Waiting', current: 0, total: 0, percent: 0 };
      this.isWorking = false;
      this.watermarkLogo = null;
      this.render();
    }

    render() {
      this.root.innerHTML = `
        <div class="kivfc-app">
          ${this.renderBrand()}
          <div class="kivfc-toolbar">
            <div class="kivfc-modebar" role="tablist" aria-label="Converter mode">
              <button type="button" class="${this.mode === 'image' ? 'is-active' : ''}" data-mode="image" role="tab" aria-selected="${this.mode === 'image'}">${escapeHtml(strings.imageMode)}</button>
              <button type="button" class="${this.mode === 'video' ? 'is-active' : ''}" data-mode="video" role="tab" aria-selected="${this.mode === 'video'}">${escapeHtml(strings.videoMode)}</button>
            </div>
            <p>${escapeHtml(strings.mediaLibraryOnly)}</p>
          </div>

          ${this.notice ? `<div class="kivfc-notice">${escapeHtml(this.notice)}</div>` : ''}

          <div class="kivfc-layout">
            <section class="kivfc-card kivfc-selection-card">
              <div class="kivfc-card-heading">
                <div>
                  <span>Step 1</span>
                  <h2>${escapeHtml(strings.selectedMedia)}</h2>
                </div>
                <strong>${this.media.length} selected</strong>
              </div>
              ${this.renderMediaPicker()}
              ${this.renderSelectedMedia()}
            </section>

            <aside class="kivfc-card">
              <div class="kivfc-card-heading">
                <div>
                  <span>Step 2</span>
                  <h2>${escapeHtml(strings.conversionSettings)}</h2>
                </div>
              </div>
              ${this.renderSettings()}
              <div class="kivfc-actions">
                <button class="kivfc-primary" type="button" data-action="convert" ${this.isWorking || this.media.length === 0 ? 'disabled' : ''}>
                  ${escapeHtml(this.mode === 'image' ? strings.convertImages : strings.convertVideos)}
                </button>
                <button class="kivfc-secondary" type="button" data-action="clear" ${this.isWorking || this.media.length === 0 ? 'disabled' : ''}>${escapeHtml(strings.clear)}</button>
              </div>
            </aside>
          </div>

          ${this.renderProgress()}
          ${this.renderResults()}
        </div>
      `;

      this.bindEvents();
    }

    renderBrand() {
      const creator = data.creatorName || 'Khawaja Abdul Rehman';
      const creatorText = `Created by ${creator}`;
      const logo = data.logoUrl
        ? `<img src="${escapeHtml(data.logoUrl)}" alt="" width="54" height="54">`
        : '<span class="kivfc-brand-mark" aria-hidden="true">K</span>';
      const credit = data.creatorUrl
        ? `<a href="${escapeHtml(data.creatorUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(creatorText)}</a>`
        : `<span>${escapeHtml(creatorText)}</span>`;

      return `
        <div class="kivfc-brand">
          ${logo}
          <div>
            <strong>Image &amp; Video Format Converter by Khawaja</strong>
            ${credit}
          </div>
        </div>
      `;
    }

    renderMediaPicker() {
      return `
        <div class="kivfc-picker">
          <div class="kivfc-picker-icon" aria-hidden="true">+</div>
          <div>
            <strong>${escapeHtml(this.mode === 'image' ? strings.selectImages : strings.selectVideos)}</strong>
            <span>${this.mode === 'image' ? 'Choose uploaded image attachments only.' : 'Choose uploaded video attachments only.'}</span>
          </div>
          <button type="button" class="kivfc-secondary" data-action="select-media">
            ${escapeHtml(this.media.length ? strings.changeSelection : (this.mode === 'image' ? strings.selectImages : strings.selectVideos))}
          </button>
        </div>
      `;
    }

    renderSelectedMedia() {
      if (this.media.length === 0) {
        return '<div class="kivfc-empty">No Media Library items selected yet.</div>';
      }

      return `
        <div class="kivfc-media-grid">
          ${this.media.map((item) => this.renderMediaCard(item)).join('')}
        </div>
      `;
    }

    renderMediaCard(item) {
      const preview = item.type === 'image'
        ? `<img src="${escapeHtml(item.thumbnailUrl || item.url)}" alt="">`
        : `<div class="kivfc-video-thumb" aria-hidden="true">Video</div>`;

      return `
        <article class="kivfc-media-card">
          ${preview}
          <div>
            <strong title="${escapeHtml(item.filename)}">${escapeHtml(item.filename)}</strong>
            <span>${escapeHtml(item.mime || 'media')}</span>
            <em class="kivfc-status kivfc-status--${escapeHtml(item.status)}">${escapeHtml(item.error || item.status)}</em>
          </div>
          <button type="button" class="kivfc-icon-button" data-remove-media="${item.id}" aria-label="Remove media">×</button>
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
            <span>Output format</span>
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
            <span>Output format</span>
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
            <span>Optional</span>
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
          <button type="button" class="kivfc-secondary" data-action="select-logo" ${disabled ? 'disabled' : ''}>${escapeHtml(strings.selectLogo)}</button>
          ${this.watermarkLogo ? `<img src="${escapeHtml(this.watermarkLogo.thumbnailUrl || this.watermarkLogo.url)}" alt=""><button type="button" class="kivfc-icon-button" data-action="remove-logo" aria-label="Remove logo">×</button>` : '<span>No logo selected</span>'}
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
        <section class="kivfc-card kivfc-results">
          <div class="kivfc-results-heading">
            <div>
              <span>Step 3</span>
              <h2>${escapeHtml(strings.conversionResults)}</h2>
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
        ? `<img class="kivfc-result-preview" src="${escapeHtml(result.url)}" alt="">`
        : `<video class="kivfc-result-preview" src="${escapeHtml(result.url)}" controls></video>`;
      const attachmentLink = result.savedAttachment && result.savedAttachment.editUrl
        ? `<a class="kivfc-secondary" href="${escapeHtml(result.savedAttachment.editUrl)}">${escapeHtml(strings.openAttachment)}</a>`
        : '';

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
          <div class="kivfc-save-state">${escapeHtml(strings.savedToLibrary)}</div>
          <div class="kivfc-result-actions">
            ${attachmentLink}
            <button type="button" class="kivfc-primary" data-download="${result.id}">${escapeHtml(strings.download)}</button>
          </div>
        </article>
      `;
    }

    bindEvents() {
      this.root.querySelectorAll('[data-mode]').forEach((button) => {
        button.addEventListener('click', () => this.setMode(button.dataset.mode));
      });

      this.root.querySelectorAll('[data-setting]').forEach((control) => {
        const eventName = control.tagName === 'SELECT' || control.type === 'checkbox' ? 'change' : 'input';
        control.addEventListener(eventName, () => this.updateSetting(control));
      });

      this.root.querySelectorAll('[data-remove-media]').forEach((button) => {
        button.addEventListener('click', () => this.removeMedia(Number(button.dataset.removeMedia)));
      });

      const selectMedia = this.root.querySelector('[data-action="select-media"]');
      if (selectMedia) {
        selectMedia.addEventListener('click', () => this.openMediaLibrary(this.mode));
      }

      const selectLogo = this.root.querySelector('[data-action="select-logo"]');
      if (selectLogo) {
        selectLogo.addEventListener('click', () => this.openMediaLibrary('image', true));
      }

      const removeLogo = this.root.querySelector('[data-action="remove-logo"]');
      if (removeLogo) {
        removeLogo.addEventListener('click', () => {
          this.watermarkLogo = null;
          this.render();
        });
      }

      const convertButton = this.root.querySelector('[data-action="convert"]');
      if (convertButton) {
        convertButton.addEventListener('click', () => this.convertAll());
      }

      const clearButton = this.root.querySelector('[data-action="clear"]');
      if (clearButton) {
        clearButton.addEventListener('click', () => this.clearAll());
      }

      this.root.querySelectorAll('[data-download]').forEach((button) => {
        button.addEventListener('click', () => {
          const result = this.results.find((item) => item.id === button.dataset.download);
          if (result) {
            downloadBlob(result.blob, result.outputName);
          }
        });
      });
    }

    setMode(nextMode) {
      if (!['image', 'video'].includes(nextMode) || this.mode === nextMode || this.isWorking) {
        return;
      }

      this.mode = nextMode;
      this.media = [];
      this.results = [];
      this.notice = '';
      this.progress = { label: 'Waiting', current: 0, total: 0, percent: 0 };
      this.render();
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

    openMediaLibrary(type, isLogo = false) {
      if (!window.wp || !window.wp.media) {
        this.notice = 'The WordPress Media Library is not available on this screen.';
        this.render();
        return;
      }

      const frame = window.wp.media({
        title: isLogo ? strings.selectLogo : (type === 'image' ? strings.selectImages : strings.selectVideos),
        button: { text: isLogo ? strings.selectLogo : strings.changeSelection },
        library: { type },
        multiple: !isLogo,
      });

      frame.on('select', () => {
        const selection = frame.state().get('selection');
        const selected = [];

        selection.each((attachment) => {
          selected.push(normalizeAttachment(attachment.toJSON()));
        });

        if (isLogo) {
          this.watermarkLogo = selected[0] || null;
          this.settings.watermarkEnabled = true;
          this.settings.watermarkMode = 'image';
        } else {
          this.media = selected
            .filter((item) => item.type === type)
            .slice(0, Number(data.maxSelection) || 50)
            .map((item) => Object.assign({}, item, { status: 'ready', error: '' }));
          this.results = [];
          this.notice = '';
        }

        this.render();
      });

      frame.open();
    }

    removeMedia(id) {
      this.media = this.media.filter((item) => item.id !== id);
      this.render();
    }

    clearAll() {
      this.results.forEach((item) => URL.revokeObjectURL(item.url));
      this.media = [];
      this.results = [];
      this.notice = '';
      this.progress = { label: 'Waiting', current: 0, total: 0, percent: 0 };
      this.render();
    }

    async convertAll() {
      if (this.isWorking || this.media.length === 0) {
        this.notice = strings.noSelection;
        this.render();
        return;
      }

      this.results.forEach((item) => URL.revokeObjectURL(item.url));
      this.results = [];
      this.notice = '';
      this.isWorking = true;
      this.media = this.media.map((item) => Object.assign({}, item, { status: 'ready', error: '' }));
      this.progress = { label: 'Starting', current: 0, total: this.media.length, percent: 0 };
      this.render();

      const converted = [];

      for (let index = 0; index < this.media.length; index += 1) {
        const item = this.media[index];
        item.status = 'working';
        this.progress = {
          label: 'Converting',
          current: index,
          total: this.media.length,
          percent: Math.round((index / this.media.length) * 100),
        };
        this.render();

        try {
          const result = this.mode === 'image'
            ? await this.convertImage(item)
            : await this.convertVideo(item, index);

          item.status = 'saving';
          this.progress.label = strings.savingToLibrary;
          this.render();

          result.savedAttachment = await this.saveConvertedMedia(result, item.id);
          item.status = 'done';
          converted.push(result);
        } catch (error) {
          item.status = 'failed';
          item.error = getErrorMessage(error);
        }

        this.progress = {
          label: index + 1 === this.media.length ? 'Complete' : 'Converting',
          current: index + 1,
          total: this.media.length,
          percent: Math.round(((index + 1) / this.media.length) * 100),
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
      const sourceBlob = await fetchMediaBlob(item.url);
      const image = await loadImageFromBlob(sourceBlob);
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

      return this.buildResult(item, blob, format.extension, 'image');
    }

    async convertVideo(item, index) {
      const format = videoFormats.find((entry) => entry.value === this.settings.videoFormat) || videoFormats[0];
      const mimeType = getSupportedVideoMime(format.value);
      if (!mimeType) {
        throw new Error(strings.unsupportedVideo);
      }

      const sourceBlob = await fetchMediaBlob(item.url);
      const maxWidth = parsePositiveNumber(this.settings.videoMaxWidth);
      const blob = await encodeVideoFromCanvas(
        sourceBlob,
        mimeType,
        Number(this.settings.quality),
        maxWidth,
        (fileProgress) => {
          const percent = ((index + fileProgress) / this.media.length) * 100;
          this.progress = {
            label: 'Encoding video',
            current: index,
            total: this.media.length,
            percent: Math.min(99, Math.round(percent)),
          };
          this.render();
        },
      );

      return this.buildResult(item, blob, format.extension, 'video');
    }

    buildResult(item, blob, extension, previewType) {
      const outputName = buildOutputName(this.settings.filePrefix, item.filename || getFileNameFromUrl(item.url), extension);

      return {
        id: makeId(),
        sourceName: item.filename || item.title || 'media',
        outputName,
        originalSize: Number(item.filesizeInBytes) || blob.size,
        convertedSize: blob.size,
        convertedAt: Date.now(),
        blob,
        url: URL.createObjectURL(blob),
        previewType,
      };
    }

    async saveConvertedMedia(result, sourceAttachmentId) {
      const formData = new FormData();
      formData.append('action', data.ajaxAction || 'kivfc_save_converted_media');
      formData.append('nonce', data.nonce || '');
      formData.append('source_attachment_id', String(sourceAttachmentId || 0));
      formData.append('file_name', result.outputName);
      formData.append('file', result.blob, result.outputName);

      const response = await fetch(data.ajaxUrl || window.ajaxurl, {
        method: 'POST',
        credentials: 'same-origin',
        body: formData,
      });
      const payload = await response.json();

      if (!response.ok || !payload || !payload.success) {
        throw new Error((payload && payload.data && payload.data.message) || strings.uploadError);
      }

      return payload.data;
    }

    async applyImageWatermark(context, canvasWidth, canvasHeight) {
      if (!this.settings.watermarkEnabled) {
        return;
      }

      if (this.settings.watermarkMode === 'image') {
        if (!this.watermarkLogo) {
          return;
        }
        const logoBlob = await fetchMediaBlob(this.watermarkLogo.url);
        const logo = await loadImageFromBlob(logoBlob);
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
      context.fillStyle = this.settings.watermarkColor || '#111827';
      context.textBaseline = 'middle';
      context.textAlign = 'left';
      context.shadowColor = 'rgb(255 255 255 / 0.52)';
      context.shadowBlur = Math.max(2, Math.round(fontSize * 0.06));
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

  async function encodeVideoFromCanvas(blob, mimeType, quality, maxWidth, onProgress) {
    if (typeof MediaRecorder === 'undefined') {
      throw new Error(strings.unsupportedVideo);
    }

    const sourceUrl = URL.createObjectURL(blob);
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

  async function fetchMediaBlob(url) {
    const response = await fetch(url, { credentials: 'same-origin' });
    if (!response.ok) {
      throw new Error(strings.fetchError);
    }
    return response.blob();
  }

  function normalizeAttachment(attachment) {
    const sizes = attachment.sizes || {};
    const thumbnail = sizes.thumbnail || sizes.medium || sizes.full || {};
    const url = attachment.url || (sizes.full && sizes.full.url) || '';
    const mime = attachment.mime || attachment.mimeType || '';

    return {
      id: Number(attachment.id),
      title: attachment.title || attachment.name || '',
      filename: attachment.filename || getFileNameFromUrl(url),
      url,
      mime,
      type: mime.indexOf('video/') === 0 || attachment.type === 'video' ? 'video' : 'image',
      filesizeHumanReadable: attachment.filesizeHumanReadable || '',
      filesizeInBytes: Number(attachment.filesizeInBytes) || 0,
      thumbnailUrl: thumbnail.url || url,
      status: 'ready',
      error: '',
    };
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

  function loadImageFromBlob(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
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
    const horizontal = position.indexOf('left') !== -1 ? 'left' : position.indexOf('right') !== -1 ? 'right' : 'center';
    const vertical = position.indexOf('top') !== -1 ? 'top' : position.indexOf('bottom') !== -1 ? 'bottom' : 'center';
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
    context.globalAlpha = backdrop === 'dark' ? 0.55 : 0.72;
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
    const baseName = String(fileName || 'converted').replace(/\.[^/.]+$/, '') || 'converted';
    return `${prefix || ''}${baseName}.${extension}`;
  }

  function getFileNameFromUrl(url) {
    try {
      const pathname = new URL(url, window.location.href).pathname;
      return decodeURIComponent(pathname.split('/').pop() || 'media');
    } catch (error) {
      return 'media';
    }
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
    if (!Number.isFinite(bytes) || bytes <= 0) {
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
