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
    'Differenz: abziehen (Sensor, W), z. B. Zähler 2 einer Zählerkaskade':'Subtract difference (sensor, W), e.g. meter 2 in a meter cascade',
    'Differenz: dazurechnen (Sensor, W, optional)':'Add difference (sensor, W, optional)',
    'CO₂-Intensität (g/kWh, z. B. Electricity Maps)':'CO₂ intensity (g/kWh, e.g. Electricity Maps)',
    'Tageswert heute (kWh)':'Today’s energy (kWh)','Name der Tageswert-Kachel (optional)':'Daily tile name (optional)',
    'Tageswert von „Haus heute“ abziehen':'Subtract daily value from “Home today”',
    'Tagesertrag zählt ohne Batterie-Ladung (Hybrid-Wechselrichter)':'Daily yield excludes battery charging (hybrid inverter)',
    'Prognose (Leistung in W/kW oder Tagesprognose in kWh)':'Forecast (power in W/kW or daily forecast in kWh)',
    'Prognose morgen (kWh, z. B. Forecast.Solar)':'Tomorrow forecast (kWh, e.g. Forecast.Solar)',
    'Prognose übermorgen (kWh, optional)':'Day-after-tomorrow forecast (kWh, optional)',
    'Preis (Sensor oder Helfer, pro kWh)':'Price (sensor or helper, per kWh)','oder fester Preis (Cent pro kWh)':'or fixed price (cents per kWh)',
    'oder getrennt: Bezug aus dem Netz (Sensor, W)':'or separate grid import (sensor, W)',
    'oder getrennt: Einspeisung ins Netz (Sensor, W)':'or separate grid export (sensor, W)',
    'oder getrennt: Ladeleistung (Sensor)':'or separate charging power (sensor)',
    'oder getrennt: Entladeleistung (Sensor)':'or separate discharging power (sensor)',
    'Entladegrenze (Sensor oder Helfer, %)':'Discharge limit (sensor or helper, %)',
    'Maximalladung (Sensor oder Helfer, %)':'Maximum charge (sensor or helper, %)',
    'Hausverbrauch enthält die zweite Anlage nicht':'Home consumption excludes the second system',
    'Nur die größten Verbraucher zeigen (Anzahl)':'Show only the largest consumers (count)',
    'Klick auf die Batterie-Kachel öffnet':'Clicking the battery tile opens',
    'Geladen heute (kWh)':'Charged today (kWh)','Entladen heute (kWh)':'Discharged today (kWh)',
    'Speicher hinter dem Zähler (zählt wie ein Gerät im Haus)':'Battery behind the meter (counted as a home device)',
    'Strompreis Bezug (Sensor, pro kWh)':'Grid import price (sensor, per kWh)',
    'Einspeisevergütung (Sensor, pro kWh)':'Feed-in tariff (sensor, per kWh)',
    'Große Zahl der Batterie-Kachel (nur mit „Solar läuft durch den Speicher“)':'Large number on battery tile (only when solar flows through battery)',
    'Eigenbedarf des Speichers (Sensor, optional)':'Battery self-consumption (sensor, optional)',
    'kWh je Liter (nur Öl, Standard 10)':'kWh per litre (oil only, default 10)',
    'Ohne Namen (nur der Wert)':'No name (value only)','Akzentfarbe (z. B. 34,197,94 oder #22c55e)':'Accent color (e.g. 34,197,94 or #22c55e)',
    'Tageswerte aus Gesamtzählern berechnen (wie das Energie-Dashboard)':'Calculate daily values from total meters (like the Energy dashboard)',
    'Warum?-Erklärung (? an Netz, Solar und Batterie)':'Why? explanation (? on grid, solar and battery)',
    'Läuft durch Speicher Nr. (0 = direkt ins Haus)':'Flows through battery no. (0 = directly to home)',
    'Größe der Beschriftungen (nur kleine Texte, Zahl z. B. 1,5)':'Label size (small text only, e.g. 1.5)',
    'Größe der Zahl über dem Haus (Faktor, z. B. 1,5)':'Size of number above home (factor, e.g. 1.5)',
    'Größe der Kachel':'Tile size','Wetter (Entität, zeigt das Himmelsband)':'Weather (entity, displays weather strip)',
    'Farbe der Zahl beim Haus':'Color of the number in the home tile','Auf Bildschirmhöhe skalieren':'Scale to screen height',
    'Zusatzwert (Sensor, z. B. Temperatur)':'Additional value (sensor, e.g. temperature)',
    'Ausgang ins Haus (bei Durchleitung und Entladung)':'Output to home (when passing through and discharging)',
    'Verbraucher der Gruppe':'Group consumers','Einzelne Strings (bis zu 8, mit Name und Leistung)':'Individual items (up to 8, with name and power)',
    'Zweiter Netzzähler (z. B. Wärmepumpe mit eigenem Zähler)':'Second grid meter (e.g. heat pump with its own meter)',
    'Gas oder Öl (eigene Kachel, zählt nicht zum Strom)':'Gas or oil (separate tile, not counted as electricity)',
    'Öl (Anzeige in Litern)':'Oil (displayed in litres)','Wasser heute (Liter oder m³)':'Water today (litres or m³)',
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
    'Differenz: abziehen (Sensor, W), z. B. Zähler 2 einer Zählerkaskade':'Trừ chênh lệch (cảm biến W), ví dụ công tơ thứ hai',
    'Differenz: dazurechnen (Sensor, W, optional)':'Cộng thêm chênh lệch (cảm biến W, không bắt buộc)',
    'CO₂-Intensität (g/kWh, z. B. Electricity Maps)':'Cường độ CO₂ (g/kWh, ví dụ Electricity Maps)',
    'Tageswert heute (kWh)':'Điện năng hôm nay (kWh)','Name der Tageswert-Kachel (optional)':'Tên ô điện năng ngày (không bắt buộc)',
    'Tageswert von „Haus heute“ abziehen':'Trừ điện năng ngày khỏi “Điện nhà hôm nay”',
    'Tagesertrag zählt ohne Batterie-Ladung (Hybrid-Wechselrichter)':'Sản lượng ngày không tính phần sạc pin (inverter hybrid)',
    'Prognose (Leistung in W/kW oder Tagesprognose in kWh)':'Dự báo (công suất W/kW hoặc sản lượng ngày kWh)',
    'Prognose morgen (kWh, z. B. Forecast.Solar)':'Dự báo ngày mai (kWh, ví dụ Forecast.Solar)',
    'Prognose übermorgen (kWh, optional)':'Dự báo ngày kia (kWh, không bắt buộc)',
    'Preis (Sensor oder Helfer, pro kWh)':'Giá điện (cảm biến hoặc helper, mỗi kWh)','oder fester Preis (Cent pro kWh)':'hoặc giá cố định (cent/kWh)',
    'oder getrennt: Bezug aus dem Netz (Sensor, W)':'hoặc cảm biến công suất lấy điện lưới riêng (W)',
    'oder getrennt: Einspeisung ins Netz (Sensor, W)':'hoặc cảm biến công suất phát lên lưới riêng (W)',
    'oder getrennt: Ladeleistung (Sensor)':'hoặc cảm biến công suất sạc riêng','oder getrennt: Entladeleistung (Sensor)':'hoặc cảm biến công suất xả riêng',
    'Entladegrenze (Sensor oder Helfer, %)':'Ngưỡng xả (cảm biến hoặc helper, %)',
    'Maximalladung (Sensor oder Helfer, %)':'Mức sạc tối đa (cảm biến hoặc helper, %)',
    'Hausverbrauch enthält die zweite Anlage nicht':'Điện tiêu thụ nhà không bao gồm hệ thống thứ hai',
    'Nur die größten Verbraucher zeigen (Anzahl)':'Chỉ hiển thị các thiết bị tiêu thụ lớn nhất (số lượng)',
    'Klick auf die Batterie-Kachel öffnet':'Nhấn ô pin để mở',
    'Geladen heute (kWh)':'Sạc hôm nay (kWh)','Entladen heute (kWh)':'Xả hôm nay (kWh)',
    'Speicher hinter dem Zähler (zählt wie ein Gerät im Haus)':'Pin sau công tơ (được tính như thiết bị trong nhà)',
    'Strompreis Bezug (Sensor, pro kWh)':'Giá điện mua vào (cảm biến, mỗi kWh)',
    'Einspeisevergütung (Sensor, pro kWh)':'Giá bán điện lên lưới (cảm biến, mỗi kWh)',
    'Große Zahl der Batterie-Kachel (nur mit „Solar läuft durch den Speicher“)':'Số lớn trên ô pin (chỉ khi điện mặt trời đi qua pin)',
    'Eigenbedarf des Speichers (Sensor, optional)':'Điện tự dùng của pin (cảm biến, không bắt buộc)',
    'kWh je Liter (nur Öl, Standard 10)':'kWh mỗi lít (chỉ dầu, mặc định 10)',
    'Ohne Namen (nur der Wert)':'Không có tên (chỉ hiển thị giá trị)','Akzentfarbe (z. B. 34,197,94 oder #22c55e)':'Màu nhấn (ví dụ 34,197,94 hoặc #22c55e)',
    'Tageswerte aus Gesamtzählern berechnen (wie das Energie-Dashboard)':'Tính điện năng ngày từ công tơ tổng (như Energy Dashboard)',
    'Warum?-Erklärung (? an Netz, Solar und Batterie)':'Giải thích “Tại sao?” (? ở điện lưới, mặt trời và pin)',
    'Läuft durch Speicher Nr. (0 = direkt ins Haus)':'Đi qua pin số (0 = trực tiếp vào nhà)',
    'Größe der Beschriftungen (nur kleine Texte, Zahl z. B. 1,5)':'Cỡ nhãn (chỉ chữ nhỏ, ví dụ 1,5)',
    'Größe der Zahl über dem Haus (Faktor, z. B. 1,5)':'Cỡ số phía trên nhà (hệ số, ví dụ 1,5)',
    'Größe der Kachel':'Kích thước ô','Wetter (Entität, zeigt das Himmelsband)':'Thời tiết (thực thể, hiển thị dải thời tiết)',
    'Farbe der Zahl beim Haus':'Màu số ở ô nhà','Auf Bildschirmhöhe skalieren':'Co giãn theo chiều cao màn hình',
    'Zusatzwert (Sensor, z. B. Temperatur)':'Giá trị phụ (cảm biến, ví dụ nhiệt độ)',
    'Ausgang ins Haus (bei Durchleitung und Entladung)':'Công suất đầu ra vào nhà (khi truyền qua và xả)',
    'Verbraucher der Gruppe':'Thiết bị tiêu thụ trong nhóm','Einzelne Strings (bis zu 8, mit Name und Leistung)':'Thiết bị riêng lẻ (tối đa 8, có tên và công suất)',
    'Zweiter Netzzähler (z. B. Wärmepumpe mit eigenem Zähler)':'Công tơ điện lưới thứ hai (ví dụ máy bơm nhiệt có công tơ riêng)',
    'Gas oder Öl (eigene Kachel, zählt nicht zum Strom)':'Gas hoặc dầu (ô riêng, không tính vào điện)',
    'Öl (Anzeige in Litern)':'Dầu (hiển thị theo lít)','Wasser heute (Liter oder m³)':'Nước hôm nay (lít hoặc m³)',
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