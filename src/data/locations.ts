export type ZoneId = 'south' | 'center' | 'west' | 'east';

export interface CampusLocation {
  id: string;
  name: string;
  shortName: string;
  zone: ZoneId;
  zoneLabel: string;
  description: string;
  position: [number, number, number];
  labelOffsetY: number;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  accentHex: string;
}

export const ZONE_META: Record<
  ZoneId,
  { label: string; badgeHex: string; order: number }
> = {
  south: {
    label: 'ด้านหน้า (ทิศใต้)',
    badgeHex: '#f59e0b',
    order: 1,
  },
  center: {
    label: 'โซนกลาง',
    badgeHex: '#ef4444',
    order: 2,
  },
  west: {
    label: 'โซนซ้าย',
    badgeHex: '#2563eb',
    order: 3,
  },
  east: {
    label: 'โซนขวา',
    badgeHex: '#10b981',
    order: 4,
  },
};

export const OVERVIEW_CAMERA = {
  position: [0, 62, 88] as [number, number, number],
  target: [0, 1, 0] as [number, number, number],
};

export const CAMPUS_LOCATIONS: CampusLocation[] = [
  // ด้านหน้า (ทิศใต้ - ริมถนนเถินบุรี)
  {
    id: 'road-thoenburi',
    name: 'ถนนเถินบุรี',
    shortName: 'ถนนเถินบุรี',
    zone: 'south',
    zoneLabel: 'ด้านหน้า (ทิศใต้)',
    description:
      'ถนนสายหลักด้านหน้าทางเข้าวัดล้อมแรดและโรงเรียนศรีสุนทรสีลวิสุทธิ์ มีทางม้าลาย ซุ้มประตูด้านข้าง และไฟถนนสว่างไสวยามค่ำคืน',
    position: [0, 0, 44],
    labelOffsetY: 4.5,
    cameraPosition: [18, 18, 68],
    cameraTarget: [0, 1, 44],
    accentHex: '#f59e0b',
  },
  {
    id: 'pratu-khong',
    name: 'ประตูโขง',
    shortName: 'ประตูโขง',
    zone: 'south',
    zoneLabel: 'ด้านหน้า (ทิศใต้)',
    description:
      'ซุ้มประตูโขงสถาปัตยกรรมล้านนาอันสง่างามตั้งอยู่กึ่งกลางด้านหน้า เชื่อมต่อจากถนนเถินบุรีเข้าสู่วิหารวัดล้อมแรด',
    position: [0, 0, 32],
    labelOffsetY: 12.2,
    cameraPosition: [11, 11, 49],
    cameraTarget: [0, 5, 32],
    accentHex: '#f59e0b',
  },
  {
    id: 'sign-school',
    name: 'ป้ายโรงเรียน',
    shortName: 'ป้ายโรงเรียน',
    zone: 'south',
    zoneLabel: 'ด้านหน้า (ทิศใต้)',
    description:
      'ป้ายโรงเรียนศรีสุนทรสีลวิสุทธิ์ตั้งอยู่ฝั่งซ้ายของประตูโขงริมถนนเถินบุรี พร้อมโคมไฟส่องป้ายในเวลากลางคืน',
    position: [-13, 0, 34],
    labelOffsetY: 6.2,
    cameraPosition: [-13, 7, 46],
    cameraTarget: [-13, 2.5, 34],
    accentHex: '#3b82f6',
  },
  {
    id: 'sign-temple',
    name: 'ป้ายวัด',
    shortName: 'ป้ายวัดล้อมแรด',
    zone: 'south',
    zoneLabel: 'ด้านหน้า (ทิศใต้)',
    description:
      'ป้ายวัดล้อมแรดตั้งอยู่ฝั่งขวาของประตูโขงริมถนนเถินบุรี ตกแต่งสีทองแดงชาดแบบล้านนา',
    position: [13, 0, 34],
    labelOffsetY: 6.2,
    cameraPosition: [13, 7, 46],
    cameraTarget: [13, 2.5, 34],
    accentHex: '#ef4444',
  },

  // โซนกลาง
  {
    id: 'viharn',
    name: 'วิหารวัดล้อมแรด',
    shortName: 'วิหารวัดล้อมแรด',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    description:
      'วิหารวัดล้อมแรด (วัดหลวงลอมแรต) ตั้งเด่นกลางพื้นที่ หันหน้าสู่ประตูโขง โดดเด่นด้วยหลังคาซ้อนชั้นทรงล้านนาและหน้าบันสีทองอร่าม',
    position: [0, 0, 5],
    labelOffsetY: 16.5,
    cameraPosition: [21, 17, 27],
    cameraTarget: [0, 5.5, 5],
    accentHex: '#ef4444',
  },
  {
    id: 'ho-tham',
    name: 'หอธรรม (หอไตร)',
    shortName: 'หอธรรม (หอไตร)',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    description:
      'หอธรรม (หอไตร) ธรรมเจดีย์สีขาวทรงล้านนา ตั้งอยู่เยื้องด้านขวาหลังวิหารวัดล้อมแรด ประดับยอดฉัตรทองส่องประกายยามค่ำคืน',
    position: [17, 0, -11],
    labelOffsetY: 15.5,
    cameraPosition: [29, 14, 6],
    cameraTarget: [17, 6, -11],
    accentHex: '#f97316',
  },
  {
    id: 'canteen',
    name: 'โรงอาหาร',
    shortName: 'โรงอาหาร',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    description:
      'โรงอาหาร-กุฏิกรรมฐาน ตั้งอยู่แนวด้านบนโซนกลางติดถนนราชอุทิศ โปร่งสบายด้วยหลังคาทรงกว้างและแสงไฟอบอุ่นในยามค่ำ',
    position: [0, 0, -33],
    labelOffsetY: 9.8,
    cameraPosition: [16, 13, -15],
    cameraTarget: [0, 3, -33],
    accentHex: '#14b8a6',
  },

  // โซนซ้าย (ฝั่งถนนล้อมแรด ซอย 6)
  {
    id: 'school-building',
    name: 'โรงเรียนศรีสุนทรสีลวิสุทธิ์',
    shortName: 'โรงเรียนศรีสุนทรฯ',
    zone: 'west',
    zoneLabel: 'โซนซ้าย',
    description:
      'อาคารเรียนโรงเรียนศรีสุนทรสีลวิสุทธิ์ (อาคารนักปราชญ์ประภัสสริยคุณ) ตั้งวางตัวแนวเหนือ-ใต้ฝั่งซ้าย พร้อมเสาธงชาติไทยที่ลานด้านใน',
    position: [-41, 0, 1],
    labelOffsetY: 13.0,
    cameraPosition: [-18, 16, 14],
    cameraTarget: [-41, 4.5, 1],
    accentHex: '#2563eb',
  },
  {
    id: 'ubosot',
    name: 'อุโบสถ',
    shortName: 'อุโบสถ',
    zone: 'west',
    zoneLabel: 'โซนซ้าย',
    description:
      'พระอุโบสถตั้งอยู่โซนซ้ายด้านล่างถัดจากอาคารเรียน ใกล้เสาอโศกมหาราชและจุดสรงน้ำพระ ล้อมรอบด้วยกำแพงแก้วและใบเสมา',
    position: [-41, 0, 19],
    labelOffsetY: 13.5,
    cameraPosition: [-22, 14, 30],
    cameraTarget: [-41, 4.5, 19],
    accentHex: '#dc2626',
  },
  {
    id: 'library',
    name: 'ห้องสมุด',
    shortName: 'ห้องสมุด',
    zone: 'west',
    zoneLabel: 'โซนซ้าย',
    description:
      'ห้องสมุดตั้งอยู่มุมซ้ายด้านหน้าติดถนนเถินบุรี ใกล้กับอนุสาวรีย์แรด ภายในมีชั้นหนังสือและไฟอ่านหนังสือสว่างอบอุ่น',
    position: [-48, 0, 32],
    labelOffsetY: 9.0,
    cameraPosition: [-35, 11, 45],
    cameraTarget: [-48, 3, 32],
    accentHex: '#0ea5e9',
  },
  {
    id: 'sala-yansiri',
    name: 'ศาลาญานสิริ',
    shortName: 'ศาลาญานสิริ',
    zone: 'west',
    zoneLabel: 'โซนซ้าย',
    description:
      'ศาลาญานสิริตั้งอยู่โซนซ้ายด้านบนติดถนนราชอุทิศ ใกล้ต้นโพธิ์ใหญ่และลานเสาธง เป็นศาลาอเนกประสงค์สีส้มอิฐทรงล้านนา',
    position: [-29, 0, -31],
    labelOffsetY: 10.5,
    cameraPosition: [-15, 13, -15],
    cameraTarget: [-29, 3.5, -31],
    accentHex: '#eab308',
  },

  // โซนขวา (ฝั่งถนนล้อมแรด - ป่าตาล)
  {
    id: 'kuti',
    name: 'กุฏิพระภิกษุสามเณร',
    shortName: 'กุฏิพระภิกษุสามเณร',
    zone: 'east',
    zoneLabel: 'โซนขวา',
    description:
      'หมู่กุฏิพระภิกษุสามเณรตั้งอยู่มุมขวาบนของวัด ใกล้บ่อน้ำ หอฉันท์ และกุฏิเจ้าอาวาส ร่มรื่นด้วยต้นไม้และแสงไฟสีอำพันยามค่ำคืน',
    position: [37, 0, -26],
    labelOffsetY: 11.2,
    cameraPosition: [52, 16, -8],
    cameraTarget: [37, 3.5, -26],
    accentHex: '#059669',
  },
  {
    id: 'sala-setthiwan',
    name: 'ศาลาเศรษฐีวรรณ',
    shortName: 'ศาลาเศรษฐีวรรณ',
    zone: 'east',
    zoneLabel: 'โซนขวา',
    description:
      'ศาลาเศรษฐีวรรณ กริ๊ฟ ตั้งวางตัวแนวเหนือ-ใต้ด้านขวาติดถนนล้อมแรด-ป่าตาล เป็นศาลาหลังใหญ่สำหรับประกอบพิธีและกิจกรรมสำคัญ',
    position: [39, 0, 10],
    labelOffsetY: 12.8,
    cameraPosition: [18, 15, 22],
    cameraTarget: [39, 4.5, 10],
    accentHex: '#10b981',
  },
  {
    id: 'bell-tower',
    name: 'หอระฆัง',
    shortName: 'หอระฆัง',
    zone: 'east',
    zoneLabel: 'โซนขวา',
    description:
      'หอระฆังทรงล้านนา 3 ชั้น ตั้งอยู่โซนขวาด้านหน้าใกล้ป้อมยาม ภายในแขวนระฆังสำริดสีทองส่องประกายเมื่อเปิดไฟยามค่ำ',
    position: [40, 0, 27],
    labelOffsetY: 15.2,
    cameraPosition: [53, 14, 41],
    cameraTarget: [40, 6.5, 27],
    accentHex: '#f59e0b',
  },
  {
    id: 'drum-tower',
    name: 'หอกลอง',
    shortName: 'หอกลอง',
    zone: 'east',
    zoneLabel: 'โซนขวา',
    description:
      'หอกลองตั้งเคียงคู่กับหอระฆังบริเวณมุมขวาด้านหน้า ประดิษฐานกลองหลวงสีแดงทองใต้หลังคาซ้อนชั้นทรงล้านนา',
    position: [48, 0, 27],
    labelOffsetY: 13.2,
    cameraPosition: [60, 13, 40],
    cameraTarget: [48, 5, 27],
    accentHex: '#ef4444',
  },
];
