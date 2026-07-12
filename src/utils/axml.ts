/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Decodes Android's binary XML format (AXML) into a standard, human-readable XML string.
 * This parser decodes the string table, XML element chunks, attributes with their typed values,
 * and namespacing blocks.
 */
export function parseAxml(arrayBuffer: ArrayBuffer): string {
  const view = new DataView(arrayBuffer);
  if (view.byteLength < 8) {
    return "Hata: Dosya boyutu çok küçük.";
  }

  // Check Magic Number (0x00080003)
  const magic = view.getUint32(0, true);
  if (magic !== 0x00080003) {
    return `Hata: Geçersiz Android İkili XML dosyası. Magic: 0x${magic.toString(16)}`;
  }

  const fileSize = view.getUint32(4, true);
  let pos = 8;

  // Expect String Pool Chunk (0x001c0001)
  if (pos + 8 > view.byteLength) return "Hata: Dosya kesilmiş (String Pool bulunamadı).";
  const chunkType = view.getUint32(pos, true);
  const chunkSize = view.getUint32(pos + 4, true);

  if (chunkType !== 0x001c0001) {
    return `Hata: String Pool Chunk bekleniyordu ama 0x${chunkType.toString(16)} bulundu.`;
  }

  const stringCount = view.getUint32(pos + 8, true);
  const styleCount = view.getUint32(pos + 12, true);
  const flags = view.getUint32(pos + 16, true);
  const stringPoolOffset = view.getUint32(pos + 20, true);
  const stylePoolOffset = view.getUint32(pos + 24, true);

  // Read string offsets
  const offsets: number[] = [];
  let offsetPos = pos + 28;
  for (let i = 0; i < stringCount; i++) {
    if (offsetPos + 4 > view.byteLength) break;
    offsets.push(view.getUint32(offsetPos, true));
    offsetPos += 4;
  }

  const isUtf8 = (flags & (1 << 8)) !== 0;
  const stringPoolStart = pos + stringPoolOffset;
  const strings: string[] = [];

  // Parse strings from String Pool
  for (let i = 0; i < stringCount; i++) {
    const start = stringPoolStart + offsets[i];
    if (start >= view.byteLength) {
      strings.push("");
      continue;
    }

    if (isUtf8) {
      // UTF-8: length of string is first, then length of bytes
      let len = view.getUint8(start);
      let dataStart = start + 1;
      if (len & 0x80) {
        if (start + 1 < view.byteLength) {
          const nextByte = view.getUint8(start + 1);
          len = ((len & 0x7f) << 8) | nextByte;
          dataStart = start + 2;
        }
      }

      let u8len = dataStart < view.byteLength ? view.getUint8(dataStart) : 0;
      let strBytesStart = dataStart + 1;
      if (u8len & 0x80) {
        if (dataStart + 1 < view.byteLength) {
          const nextByte = view.getUint8(dataStart + 1);
          u8len = ((u8len & 0x7f) << 8) | nextByte;
          strBytesStart = dataStart + 2;
        }
      }

      if (strBytesStart + u8len > view.byteLength) {
        strings.push("");
        continue;
      }

      const bytes: number[] = [];
      for (let j = 0; j < u8len; j++) {
        bytes.push(view.getUint8(strBytesStart + j));
      }

      try {
        const utf8decoder = new TextDecoder("utf-8");
        strings.push(utf8decoder.decode(new Uint8Array(bytes)));
      } catch (e) {
        strings.push(String.fromCharCode(...bytes));
      }
    } else {
      // UTF-16: length is in chars (2 bytes per char)
      let charLen = view.getUint16(start, true);
      let dataStart = start + 2;
      if (charLen & 0x8000) {
        if (start + 3 < view.byteLength) {
          const nextVal = view.getUint16(start + 2, true);
          charLen = ((charLen & 0x7fff) << 16) | nextVal;
          dataStart = start + 4;
        }
      }

      if (dataStart + charLen * 2 > view.byteLength) {
        strings.push("");
        continue;
      }

      const chars: number[] = [];
      for (let j = 0; j < charLen; j++) {
        chars.push(view.getUint16(dataStart + j * 2, true));
      }
      strings.push(String.fromCharCode(...chars));
    }
  }

  // Move position forward past String Pool Chunk
  pos += chunkSize;

  // Skip Resource IDs Chunk (0x00080180) if present
  if (pos + 8 <= view.byteLength) {
    const nextType = view.getUint32(pos, true);
    const nextSize = view.getUint32(pos + 4, true);
    if (nextType === 0x00080180) {
      pos += nextSize;
    }
  }

  // Read XML Chunks
  let indent = 0;
  let xml = '<?xml version="1.0" encoding="utf-8"?>\n';
  const getIndent = () => "  ".repeat(indent);
  const namespaceMap = new Map<string, string>(); // uri -> prefix

  while (pos < view.byteLength) {
    if (pos + 8 > view.byteLength) break;
    const type = view.getUint32(pos, true);
    const size = view.getUint32(pos + 4, true);

    if (size <= 0 || pos + size > view.byteLength) {
      break; // Safe exit on corruption/truncation
    }

    switch (type) {
      case 0x00100100: { // START_NAMESPACE
        const prefixIdx = view.getUint32(pos + 16, true);
        const uriIdx = view.getUint32(pos + 20, true);
        const prefix = strings[prefixIdx] || "";
        const uri = strings[uriIdx] || "";
        namespaceMap.set(uri, prefix);
        break;
      }
      case 0x00100101: { // END_NAMESPACE
        const prefixIdx = view.getUint32(pos + 16, true);
        const uriIdx = view.getUint32(pos + 20, true);
        const prefix = strings[prefixIdx] || "";
        const uri = strings[uriIdx] || "";
        namespaceMap.delete(uri);
        break;
      }
      case 0x00100102: { // START_TAG (Start Element)
        const nsIdx = view.getUint32(pos + 16, true);
        const nameIdx = view.getUint32(pos + 20, true);
        const attrStart = view.getUint16(pos + 24, true);
        const attrSize = view.getUint16(pos + 26, true);
        const attrCount = view.getUint16(pos + 28, true);

        const tagName = strings[nameIdx] || "unknown";
        const nsUri = nsIdx !== 0xffffffff ? strings[nsIdx] : "";
        const nsPrefix = nsUri ? (namespaceMap.get(nsUri) ? namespaceMap.get(nsUri) + ":" : "") : "";

        xml += `${getIndent()}<${nsPrefix}${tagName}`;

        // Insert namespaces in root element
        if (indent === 0) {
          for (const [uri, prefix] of namespaceMap.entries()) {
            xml += ` xmlns:${prefix}="${uri}"`;
          }
        }

        // Read attributes
        let attrOffset = pos + attrStart;
        for (let a = 0; a < attrCount; a++) {
          if (attrOffset + 20 > view.byteLength) break;
          const aNsIdx = view.getUint32(attrOffset, true);
          const aNameIdx = view.getUint32(attrOffset + 4, true);
          const aRawValIdx = view.getUint32(attrOffset + 8, true);
          const aDataType = view.getUint8(attrOffset + 15);
          const aData = view.getUint32(attrOffset + 16, true);

          const attrName = strings[aNameIdx] || "unknown";
          const attrNsUri = aNsIdx !== 0xffffffff ? strings[aNsIdx] : "";
          const attrPrefix = attrNsUri ? (namespaceMap.get(attrNsUri) ? namespaceMap.get(attrNsUri) + ":" : "") : "";

          let attrValue = "";
          if (aRawValIdx !== 0xffffffff) {
            attrValue = strings[aRawValIdx];
          } else {
            // Typed attribute data
            if (aDataType === 3) { // TYPE_STRING
              attrValue = strings[aData] || "";
            } else if (aDataType === 18) { // TYPE_INT_BOOLEAN
              attrValue = aData !== 0 ? "true" : "false";
            } else if (aDataType === 17) { // TYPE_INT_HEX
              attrValue = "0x" + aData.toString(16);
            } else if (aDataType === 1) { // TYPE_REFERENCE
              attrValue = "@" + aData.toString(16);
            } else if (aDataType >= 16 && aDataType <= 31) { // TYPE_INT_DEC
              attrValue = (aData | 0).toString(); // Signed int conversion
            } else {
              attrValue = `[0x${aData.toString(16)}]`;
            }
          }

          // Escape string characters for safe XML output
          const escapedVal = attrValue
            .replace(/&/g, "&amp;")
            .replace(/"/g, "&quot;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

          xml += ` ${attrPrefix}${attrName}="${escapedVal}"`;
          attrOffset += attrSize;
        }

        xml += ">\n";
        indent++;
        break;
      }
      case 0x00100103: { // END_TAG (End Element)
        indent = Math.max(0, indent - 1);
        const nsIdx = view.getUint32(pos + 16, true);
        const nameIdx = view.getUint32(pos + 20, true);
        const tagName = strings[nameIdx] || "unknown";
        const nsUri = nsIdx !== 0xffffffff ? strings[nsIdx] : "";
        const nsPrefix = nsUri ? (namespaceMap.get(nsUri) ? namespaceMap.get(nsUri) + ":" : "") : "";

        xml += `${getIndent()}</${nsPrefix}${tagName}>\n`;
        break;
      }
      case 0x00100104: { // TEXT
        const textIdx = view.getUint32(pos + 16, true);
        const text = strings[textIdx] || "";
        if (text.trim()) {
          xml += `${getIndent()}${text}\n`;
        }
        break;
      }
    }

    pos += size;
  }

  return xml;
}

/**
 * Extracts basic metadata from decoded AndroidManifest.xml string for quick display
 */
export function extractManifestMetadata(xmlText: string) {
  const permissions: string[] = [];
  const activities: string[] = [];
  const services: string[] = [];
  const receivers: string[] = [];
  
  // Quick regex matches
  const packageMatch = xmlText.match(/package="([^"]+)"/);
  const versionCodeMatch = xmlText.match(/android:versionCode="([^"]+)"/);
  const versionNameMatch = xmlText.match(/android:versionName="([^"]+)"/);
  const minSdkMatch = xmlText.match(/android:minSdkVersion="([^"]+)"/);
  const targetSdkMatch = xmlText.match(/android:targetSdkVersion="([^"]+)"/);

  // Match permissions
  const permissionRegex = /<uses-permission[^>]*android:name="([^"]+)"/g;
  let match;
  while ((match = permissionRegex.exec(xmlText)) !== null) {
    if (!permissions.includes(match[1])) {
      permissions.push(match[1]);
    }
  }

  // Match activities
  const activityRegex = /<activity[^>]*android:name="([^"]+)"/g;
  while ((match = activityRegex.exec(xmlText)) !== null) {
    activities.push(match[1]);
  }

  // Match services
  const serviceRegex = /<service[^>]*android:name="([^"]+)"/g;
  while ((match = serviceRegex.exec(xmlText)) !== null) {
    services.push(match[1]);
  }

  // Match receivers
  const receiverRegex = /<receiver[^>]*android:name="([^"]+)"/g;
  while ((match = receiverRegex.exec(xmlText)) !== null) {
    receivers.push(match[1]);
  }

  return {
    packageName: packageMatch ? packageMatch[1] : undefined,
    versionCode: versionCodeMatch ? versionCodeMatch[1] : undefined,
    versionName: versionNameMatch ? versionNameMatch[1] : undefined,
    minSdkVersion: minSdkMatch ? minSdkMatch[1] : undefined,
    targetSdkVersion: targetSdkMatch ? targetSdkMatch[1] : undefined,
    permissions,
    activities,
    services,
    receivers,
  };
}
