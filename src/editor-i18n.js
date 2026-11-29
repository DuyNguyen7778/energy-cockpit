/* Automatische Übersetzung des Karten-Editors anhand der Home-Assistant-Profilsprache. */
(() => {
  const EN = {
    'Assistent':'Setup wizard','Alle Felder':'All fields','Formular wird geladen …':'Loading form…',
    'Das Formular konnte nicht geladen werden. Bitte den Assistenten oder den YAML-Editor verwenden.':'The form could not be loaded. Please use the setup wizard or the YAML editor.',
    'Weiter':'Next','Zurück':'Back','Fertig':'Done','Überspringen':'Skip','Optional':'Optional',
    'Solar':'Solar','Solaranlage':'Solar system','Netz':'Grid','Stromnetz':'Grid','Batterie':'Battery','Haus':'Home',
    'Zusammenfassung':'Summary','Fertigstellung':'Finish','Verbraucher':'Consumers','Weitere Speicher':'Additional batteries',
    'Wähle den Sensor, der die aktuelle Erzeugung der PV-Anlage in Watt anzeigt.':'Select the sensor that reports the PV system’s current power generation in watts.',
    'Wähle den Sensor, der den aktuellen Strombezug aus dem Netz in Watt anzeigt.':'Select the sensor that reports current grid import in watts.',
    'Aktueller Wert':'Current value','— Zurück':'— Back','← Zurück':'← Back','Weiter →':'Next →','Fertig: alle Felder anzeigen':'Done: show all fields',
    '— nichts abziehen —':'— subtract nothing —','— keiner —':'— none —','— Sensor wählen —':'— select sensor —',
    '— Schalter oder Binärsensor wählen —':'— select switch or binary sensor —','Eigener Preis in Cent pro kWh (optional)':'Custom price in cents per kWh (optional)',
    'Vorzeichen umkehren (der Sensor meldet den Verbrauch negativ)':'Invert sign (the sensor reports consumption as negative)',
    'Von „Haus heute“ abziehen':'Subtract from “Home today”','Anzeigename':'Display name','Alle passenden Sensoren':'All matching sensors',
    'Statuskachel (EIN oder AUS): ':'Status tile (ON or OFF): ','Verbraucher hinzufügen:':'Add consumer:',
    '— nichts abziehen —':'— subtract nothing —','— nicht verwenden —':'— do not use —',
    'PV-Leistung':'PV power','Anlagenleistung (kWp)':'System capacity (kWp)','Zusätzlich Watt je kWp anzeigen':'Show watts per kWp',
    'Sensor (Leistung)':'Power sensor','Sensor Ladestand (%)':'State of charge sensor (%)','Kapazität (kWh)':'Capacity (kWh)',
    'Bezug heute (kWh)':'Grid import today (kWh)','Einspeisung heute (kWh)':'Grid export today (kWh)',
    'Einzelverbraucher':'Individual consumers','Preise':'Prices','nicht gewählt':'not selected','keine':'none','berechnet':'calculated',
    'Alle passenden Sensoren':'All matching sensors','Vorschläge':'Suggestions','Eigene Auswahl':'Current selection',
    '— nicht verwenden —':'— do not use —',' (nicht gefunden)':' (not found)',' (optional)':' (optional)',
    'Wie am Gerät eingestellt (Standard)':'Use device setting (default)','Immer':'Always','Aus':'Off',
    'Normal':'Normal','Groß':'Large','Sehr groß':'Very large','Mittel':'Medium',
    'Deutsch':'German','Englisch':'English','Niederländisch':'Dutch','Französisch':'French',
    'Automatisch, wie Home Assistant (Standard)':'Automatic, same as Home Assistant (default)',
    'Titel':'Title','Anzeigename':'Display name','Symbol':'Icon','Name':'Name','Farbe':'Color',
    'Sensor':'Sensor','Leistung':'Power','Energie':'Energy','Temperatur':'Temperature','Wetter':'Weather',
    'Optional.':'Optional.','Ja':'Yes','Nein':'No','Aktiv':'Enabled','Inaktiv':'Disabled',
    'Textgröße':'Text size','Animationen':'Animations','Kurzansicht':'Compact view',
    'Größe':'Size','Einheit':'Unit','Beschriftung':'Label','Hilfe':'Help'
  };
  const VI = {
    'Assistent':'Trình hướng dẫn','Alle Felder':'Tất cả trường','Formular wird geladen …':'Đang tải biểu mẫu…',
    'Das Formular konnte nicht geladen werden. Bitte den Assistenten oder den YAML-Editor verwenden.':'Không thể tải biểu mẫu. Hãy dùng trình hướng dẫn hoặc YAML Editor.',
    'Weiter':'Tiếp theo','Zurück':'Quay lại','Fertig':'Hoàn tất','Überspringen':'Bỏ qua','Optional':'Tùy chọn',
    'Solar':'Điện mặt trời','Solaranlage':'Hệ thống điện mặt trời','Netz':'Điện lưới','Stromnetz':'Điện lưới','Batterie':'Pin lưu trữ','Haus':'Nhà',
    'Zusammenfassung':'Tổng kết','Verbraucher':'Thiết bị tiêu thụ','Weitere Speicher':'Pin lưu trữ khác',
    'Aktueller Wert':'Giá trị hiện tại','Weiter →':'Tiếp theo →','Fertig: alle Felder anzeigen':'Hoàn tất: hiển thị tất cả trường',
    '— nichts abziehen —':'— không trừ gì —','— keiner —':'— không có —','— Sensor wählen —':'— chọn cảm biến —',
    '— Schalter oder Binärsensor wählen —':'— chọn công tắc hoặc cảm biến nhị phân —',
    'Eigener Preis in Cent pro kWh (optional)':'Giá riêng (cent/kWh, không bắt buộc)',
    'Vorzeichen umkehren (der Sensor meldet den Verbrauch negativ)':'Đảo dấu (cảm biến báo mức tiêu thụ âm)',
    'Von „Haus heute“ abziehen':'Trừ khỏi mục “Điện nhà hôm nay”','Statuskachel (EIN oder AUS): ':'Ô trạng thái (BẬT hoặc TẮT): ',
    'Verbraucher hinzufügen:':'Thêm thiết bị tiêu thụ:','PV-Leistung':'Công suất PV','Anlagenleistung (kWp)':'Công suất hệ thống (kWp)','Zusätzlich Watt je kWp anzeigen':'Hiển thị thêm W trên mỗi kWp',
    'Kapazität (kWh)':'Dung lượng (kWh)','Einzelverbraucher':'Thiết bị tiêu thụ riêng lẻ','Preise':'Giá điện',
    'nicht gewählt':'chưa chọn','keine':'không có','berechnet':'tự tính',
    'Alle passenden Sensoren':'Tất cả cảm biến phù hợp','Vorschläge':'Đề xuất','Eigene Auswahl':'Lựa chọn hiện tại',
    '— nicht verwenden —':'— không sử dụng —',' (nicht gefunden)':' (không tìm thấy)',' (optional)':' (không bắt buộc)',
    'Wie am Gerät eingestellt (Standard)':'Theo cài đặt thiết bị (mặc định)','Immer':'Luôn bật','Aus':'Tắt',
    'Normal':'Bình thường','Groß':'Lớn','Sehr groß':'Rất lớn','Mittel':'Trung bình',
    'Deutsch':'Tiếng Đức','Englisch':'Tiếng Anh','Niederländisch':'Tiếng Hà Lan','Französisch':'Tiếng Pháp',
    'Automatisch, wie Home Assistant (Standard)':'Tự động theo Home Assistant (mặc định)',
    'Titel':'Tiêu đề','Anzeigename':'Tên hiển thị','Symbol':'Biểu tượng','Name':'Tên','Farbe':'Màu sắc',
    'Sensor':'Cảm biến','Leistung':'Công suất','Energie':'Năng lượng','Temperatur':'Nhiệt độ','Wetter':'Thời tiết',
    'Ja':'Có','Nein':'Không','Aktiv':'Bật','Inaktiv':'Tắt','Textgröße':'Cỡ chữ','Animationen':'Hiệu ứng','Kurzansicht':'Chế độ gọn',
    'Größe':'Kích thước','Einheit':'Đơn vị','Beschriftung':'Nhãn','Hilfe':'Trợ giúp'
  };
  WD.editorText = (value) => {
    if (typeof value !== 'string') return value;
    const dict = WD.state.lang === 'en' ? EN : WD.state.lang === 'vi' ? VI : null;
    if (!dict) return value;
    if (Object.prototype.hasOwnProperty.call(dict, value)) return dict[value];
    if (value.endsWith(' (optional)')) {
      const base = value.slice(0, -11);
      if (Object.prototype.hasOwnProperty.call(dict, base)) return dict[base] + (WD.state.lang === 'vi' ? ' (không bắt buộc)' : ' (optional)');
    }
    return value;
  };
  WD.localizeEditor = (value) => {
    if (Array.isArray(value)) return value.map(WD.localizeEditor);
    if (!value || typeof value !== 'object') return WD.editorText(value);
    const out = {};
    Object.keys(value).forEach((key) => { out[key] = WD.localizeEditor(value[key]); });
    return out;
  };
  WD.localizeEditorForm = (form) => {
    const f = Object.assign({}, form);
    f.schema = WD.localizeEditor(form.schema || []);
    if (form.computeLabel) f.computeLabel = (s) => WD.editorText(form.computeLabel(s));
    if (form.computeHelper) f.computeHelper = (s) => WD.editorText(form.computeHelper(s));
    return f;
  };
})();