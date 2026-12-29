/**
 * Production-grade Offline Bengali Font & Encoding Converter
 * Handles Bijoy ANSI / SutonnyMJ <-> Unicode bidirectional conversion
 * 
 * DESIGNED FOR JANATA BANK PLC.
 * CBS Integrated Development Cell
 */

import { BIJOY_TO_UNICODE_MAP, UNICODE_TO_BIJOY_MAP, ENGLISH_WORDS } from './bengali-mappings';
export { BIJOY_TO_UNICODE_MAP, UNICODE_TO_BIJOY_MAP, ENGLISH_WORDS };

// Helper functions for character categorization
export function isBanglaDigit(c: string): boolean {
  return c >= '০' && c <= '৯';
}

export function isBanglaPreKar(c: string): boolean {
  return c === 'ি' || c === 'ৈ' || c === 'ে';
}

export function isBanglaPostKar(c: string): boolean {
  return (
    c === 'া' ||
    c === 'ো' ||
    c === 'ৌ' ||
    c === 'ৗ' ||
    c === 'ু' ||
    c === 'ূ' ||
    c === 'ী' ||
    c === 'ৃ'
  );
}

export function isBanglaKar(c: string): boolean {
  return isBanglaPreKar(c) || isBanglaPostKar(c);
}

export function isBanglaBanjonborno(c: string): boolean {
  return (
    c === 'ক' || c === 'খ' || c === 'গ' || c === 'ঘ' || c === 'ঙ' ||
    c === 'চ' || c === 'ছ' || c === 'জ' || c === 'ঝ' || c === 'ঞ' ||
    c === 'ট' || c === 'ঠ' || c === 'ড' || c === 'ঢ' || c === 'ণ' ||
    c === 'ত' || c === 'থ' || c === 'দ' || c === 'ধ' || c === 'ন' ||
    c === 'প' || c === 'ফ' || c === 'ব' || c === 'ভ' || c === 'ম' ||
    c === 'য' || c === 'র' || c === 'ল' || c === 'শ' || c === 'ষ' ||
    c === 'স' || c === 'হ' || c === 'ড়' || c === 'ঢ়' || c === 'য়' ||
    c === 'ড়' || c === 'ঢ়' || c === 'য়' ||
    c === 'ৎ' || c === 'ং' || c === 'ঃ' || c === 'ঁ'
  );
}

export function isBanglaSoroborno(c: string): boolean {
  return (
    c === 'অ' || c === 'আ' || c === 'ই' || c === 'ঈ' ||
    c === 'উ' || c === 'ঊ' || c === 'ঋ' || c === 'ঌ' ||
    c === 'এ' || c === 'ঐ' || c === 'ও' || c === 'ঔ'
  );
}

export function isBanglaNukta(c: string): boolean {
  return c === 'ঁ';
}

export function isBanglaHalant(c: string): boolean {
  return c === '্';
}

export function isSpace(c: string): boolean {
  return c === ' ' || c === '\t' || c === '\n' || c === '\r';
}

export function isASCII(c: string): boolean {
  const code = c.charCodeAt(0);
  return code >= 0 && code < 128;
}

export function isLikelyEnglishNoContext(word: string): boolean {
  if (!word) return true;
  
  if (/[\u0980-\u09FF]/.test(word)) return false;
  
  const hasNonAscii = /[^\x00-\x7F]/.test(word);
  if (hasNonAscii) return false;
  
  if (word.length === 1) return false;
  
  if (/^\d+$/.test(word)) return true;
  
  if (ENGLISH_WORDS.has(word.toLowerCase())) return true;
  
  const isStdCap = /^[a-z]+$|^[A-Z]+$|^[A-Z][a-z]+$/.test(word);
  if (!isStdCap) return false;
  
  if (word.includes('_')) return false;
  
  if (/[qQ][^uU\s]/.test(word)) return false;
  
  const lowerWord = word.toLowerCase();
  if (/w[acdefgijkmnopqrsuvxyz]/.test(lowerWord)) return false;
  if (/vw|vg|sj|wj|ew|vq$|qy/.test(lowerWord)) return false;
  if (lowerWord.startsWith('evs')) return false;
  
  if (word.length <= 2) {
    const shortEng = new Set(['a', 'an', 'as', 'at', 'be', 'by', 'do', 'go', 'he', 'if', 'in', 'is', 'it', 'me', 'my', 'no', 'of', 'on', 'or', 'so', 'to', 'up', 'us', 'we', 'am', 'ok']);
    return shortEng.has(lowerWord);
  }
  
  return true;
}

/**
 * Checks if a word token is likely to be standard English (acronym or vocabulary).
 * Uses capitalization structures and character bigrams/trigrams offline.
 * Supports surrounding context lookup for single character words.
 */
export function isLikelyEnglish(token: string, index?: number, allTokens?: string[]): boolean {
  // Clean punctuation from token edges
  const word = token.replace(/^[.,\/#!$%\^*;:{}=\-()?"'“”]+|[.,\/#!$%\^*;:{}=\-()?"'“”]+$/g, '');
  if (!word) return true;
  
  if (/[\u0980-\u09FF]/.test(word)) return false;
  
  const hasNonAscii = /[^\x00-\x7F]/.test(word);
  if (hasNonAscii) return false;
  
  if (word.length === 1) {
    if (index !== undefined && allTokens !== undefined) {
      let leftWord = '';
      for (let k = index - 1; k >= 0; k--) {
        const t = allTokens[k];
        if (t && !/^(\s+|[.,\/#!$%\^*;:{}=\-()?"'“”]+)$/.test(t)) {
          leftWord = t.replace(/^[.,\/#!$%\^*;:{}=\-()?"'“”]+|[.,\/#!$%\^*;:{}=\-()?"'“”]+$/g, '');
          break;
        }
      }
      let rightWord = '';
      for (let k = index + 1; k < allTokens.length; k++) {
        const t = allTokens[k];
        if (t && !/^(\s+|[.,\/#!$%\^*;:{}=\-()?"'“”]+)$/.test(t)) {
          rightWord = t.replace(/^[.,\/#!$%\^*;:{}=\-()?"'“”]+|[.,\/#!$%\^*;:{}=\-()?"'“”]+$/g, '');
          break;
        }
      }
      
      const leftIsEng = leftWord ? isLikelyEnglishNoContext(leftWord) : false;
      const rightIsEng = rightWord ? isLikelyEnglishNoContext(rightWord) : false;
      
      if (leftIsEng || rightIsEng) {
        return true;
      }
    }
    return false;
  }
  
  return isLikelyEnglishNoContext(word);
}

/**
 * Rearranges vowels and modifiers when converting from Bijoy ANSI to Unicode.
 * Follows S. M. Mahbub Murshed's original algorithm.
 */
export function rearrangeBijoyToUnicode(str: string, skipRef: boolean = false): string {
  for (let i = 0; i < str.length; i++) {
    // 1. Vowel/Nukta + Halant + Consonant -> Halant + Consonant + Vowel/Nukta
    if (
      i > 0 &&
      str.charAt(i) === '্' &&
      (isBanglaKar(str.charAt(i - 1)) || isBanglaNukta(str.charAt(i - 1))) &&
      i < str.length - 1
    ) {
      let temp = str.substring(0, i - 1);
      temp += str.charAt(i);
      temp += str.charAt(i + 1);
      temp += str.charAt(i - 1);
      temp += str.substring(i + 2);
      str = temp;
    }

    // 2. RA + Halant + Vowel -> Vowel + RA + Halant
    if (
      i > 0 &&
      i < str.length - 1 &&
      str.charAt(i) === '্' &&
      str.charAt(i - 1) === 'র' &&
      str.charAt(i - 2) !== '্' &&
      isBanglaKar(str.charAt(i + 1))
    ) {
      let temp = str.substring(0, i - 1);
      temp += str.charAt(i + 1);
      temp += str.charAt(i - 1);
      temp += str.charAt(i);
      temp += str.substring(i + 2);
      str = temp;
    }

    // 3. Move Reph (র + ্্) to the end of the consonant cluster
    if (!skipRef) {
      if (
        i < str.length - 1 &&
        str.charAt(i) === 'র' &&
        isBanglaHalant(str.charAt(i + 1)) &&
        !isBanglaHalant(str.charAt(i - 1) || '')
      ) {
        let j = 1;
        while (true) {
          if (i - j < 0) break;
          if (isBanglaBanjonborno(str.charAt(i - j)) && isBanglaHalant(str.charAt(i - j - 1) || '')) {
            j += 2;
          } else if (j === 1 && isBanglaKar(str.charAt(i - j))) {
            j++;
          } else {
            break;
          }
        }
        let temp = str.substring(0, i - j);
        temp += str.charAt(i);
        temp += str.charAt(i + 1);
        temp += str.substring(i - j, i);
        temp += str.substring(i + 2);
        str = temp;
        i += 1;
        continue;
      }
    }

    // 4. Move pre-kar (ে, ৈ, ি) after the consonant cluster
    if (
      i < str.length - 1 &&
      isBanglaPreKar(str.charAt(i)) &&
      !isSpace(str.charAt(i + 1))
    ) {
      let j = 1;
      while (isBanglaBanjonborno(str.charAt(i + j) || '')) {
        if (isBanglaHalant(str.charAt(i + j + 1) || '')) {
          j += 2;
        } else {
          break;
        }
      }
      let temp = str.substring(0, i);
      temp += str.substring(i + 1, i + j + 1);
      
      let l = 0;
      if (str.charAt(i) === 'ে' && str.charAt(i + j + 1) === 'া') {
        temp += 'ো';
        l = 1;
      } else if (str.charAt(i) === 'ে' && str.charAt(i + j + 1) === 'ৗ') {
        temp += 'ৌ';
        l = 1;
      } else {
        temp += str.charAt(i);
      }
      
      temp += str.substring(i + j + l + 1);
      str = temp;
      i += j;
    }

    // 5. Chandrabindu (ঁ) should be placed after kars
    if (
      i < str.length - 1 &&
      str.charAt(i) === 'ঁ' &&
      isBanglaPostKar(str.charAt(i + 1))
    ) {
      let temp = str.substring(0, i);
      temp += str.charAt(i + 1);
      temp += str.charAt(i);
      temp += str.substring(i + 2);
      str = temp;
    }
  }

  return str;
}

/**
 * Rearranges vowels and modifiers when converting from Unicode to Bijoy ANSI.
 */
export function rearrangeUnicodeToBijoy(str: string): string {
  let cY = 0;
  for (let i = 0; i < str.length; i++) {
    // 1. Move pre-kar (ে, ৈ, ি) before the preceding consonant cluster
    if (isBanglaPreKar(str.charAt(i))) {
      let j = 1;
      while (true) {
        if (i - j < 0) break;
        if (i - j <= cY) break;
        if (isBanglaBanjonborno(str.charAt(i - j))) {
          if (isBanglaHalant(str.charAt(i - j - 1) || '')) {
            j += 2;
          } else {
            break;
          }
        } else {
          break;
        }
      }
      
      let temp = str.substring(0, i - j);
      temp += str.charAt(i);
      temp += str.substring(i - j, i);
      temp += str.substring(i + 1);
      str = temp;
      cY = i + 1;
      continue;
    }

    // 2. Move Reph (র + ্্) after the following consonant cluster and its vowels
    if (
      i < str.length - 1 &&
      str.charAt(i) === '্' &&
      str.charAt(i - 1) === 'র' &&
      !isBanglaHalant(str.charAt(i - 2) || '')
    ) {
      let j = 1;
      let aZ = 0;
      let postKar = 0;
      while (true) {
        const nextChar = str.charAt(i + j) || '';
        const nextNextChar = str.charAt(i + j + 1) || '';
        
        if (isBanglaBanjonborno(nextChar) && isBanglaHalant(nextNextChar)) {
          j += 2;
        } else if (isBanglaBanjonborno(nextChar) && isBanglaPreKar(nextNextChar)) {
          aZ = 1;
          break;
        } else if (isBanglaBanjonborno(nextChar) && isBanglaPostKar(nextNextChar)) {
          postKar = 1;
          break;
        } else {
          break;
        }
      }
      
      let temp = str.substring(0, i - 1);
      if (aZ === 1) {
        temp += str.substring(i + j + 1, i + j + 2); // pre-kar
        temp += str.substring(i + 1, i + j + 1); // consonant
        temp += str.charAt(i - 1); // "র"
        temp += str.charAt(i); // "্"
        temp += str.substring(i + j + 2);
        i += (j + 1);
      } else if (postKar === 1) {
        temp += str.substring(i + 1, i + j + 1); // consonant
        temp += str.substring(i + j + 1, i + j + 2); // post-kar
        temp += str.charAt(i - 1); // "র"
        temp += str.charAt(i); // "্"
        temp += str.substring(i + j + 2);
        i += (j + 1);
      } else {
        temp += str.substring(i + 1, i + j + 1); // consonant
        temp += str.charAt(i - 1); // "র"
        temp += str.charAt(i); // "্"
        temp += str.substring(i + j + 1);
        i += j;
      }
      str = temp;
      cY = i + 1;
      continue;
    }
  }
  return str;
}

/**
 * Automatically detects whether the text is Unicode or Bijoy ANSI.
 * Real-time responsive and offline.
 */
export function detectEncoding(text: string): 'UNICODE' | 'BIJOY_ANSI' {
  if (!text) return 'UNICODE';
  
  if (/[\u0980-\u09FF]/.test(text)) {
    return 'UNICODE';
  }
  
  const bijoySignatureRegex = /[‡ˆ‰Š‹ŒŽª«¬®¯°±²³´µ¶·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿ]/;
  if (bijoySignatureRegex.test(text)) {
    return 'BIJOY_ANSI';
  }
  
  if (/‡[a-zA-Z]|w[a-zA-Z]|[a-zA-Z]v|[a-zA-Z]_[a-zA-Z]/.test(text)) {
    return 'BIJOY_ANSI';
  }
  
  return 'BIJOY_ANSI';
}

/**
 * Converts Bijoy ANSI/SutonnyMJ text to Unicode.
 * Preserves English tokens and existing Unicode tokens.
 */
export function convertBijoyToUnicode(text: string): string {
  if (!text) return '';
  
  // Split by words and preserve all separators (whitespace, punctuation)
  const tokens = text.split(/(\s+|[.,\/#!$%\^*;:{}=\-()?"'“”]+)/);
  
  const convertedTokens = tokens.map((token, idx) => {
    if (!token) return '';
    
    // 1. Keep separators as is
    if (/^(\s+|[.,\/#!$%\^*;:{}=\-()?"'“”]+)$/.test(token)) {
      return token;
    }
    
    // 2. Keep Unicode as is
    if (/[\u0980-\u09FF]/.test(token)) {
      return token;
    }
    
    // 3. Keep English as is
    if (isLikelyEnglish(token, idx, tokens)) {
      return token;
    }
    
    // Otherwise, convert Bijoy ANSI -> Unicode
    let result = token;
    for (const [asciiPattern, unicodeReplacement] of BIJOY_TO_UNICODE_MAP) {
      const regex = new RegExp(asciiPattern, 'g');
      result = result.replace(regex, unicodeReplacement);
    }
    
    result = rearrangeBijoyToUnicode(result, false);
    result = result.replace(/অা/g, 'আ');
    result = result.replace(/্্/g, '্');
    
    return result;
  });
  
  return convertedTokens.join('');
}

/**
 * Converts Unicode Bangla text to Bijoy ANSI/SutonnyMJ.
 * Preserves English tokens.
 */
export function convertUnicodeToBijoy(text: string): string {
  if (!text) return '';
  
  // Split by words and preserve all separators (whitespace, punctuation)
  const tokens = text.split(/(\s+|[.,\/#!$%\^*;:{}=\-()?"'“”]+)/);
  
  const convertedTokens = tokens.map(token => {
    if (!token) return '';
    
    // 1. Keep separators as is
    if (/^(\s+|[.,\/#!$%\^*;:{}=\-()?"'“”]+)$/.test(token)) {
      return token;
    }
    
    // 2. If it contains NO Unicode Bangla, it is English or already Bijoy - keep as is
    if (!/[\u0980-\u09FF]/.test(token)) {
      return token;
    }
    
    // Otherwise, convert Unicode -> Bijoy ANSI
    let result = token;
    result = result.replace(/ো/g, 'ো');
    result = result.replace(/ৌ/g, 'ৌ');
    
    result = rearrangeUnicodeToBijoy(result);
    
    for (const [unicodePattern, asciiReplacement] of UNICODE_TO_BIJOY_MAP) {
      result = result.replaceAll(unicodePattern, asciiReplacement);
    }
    
    return result;
  });
  
  return convertedTokens.join('');
}

export function toBanglaDigits(num: number | string | undefined | null): string {
  if (num === undefined || num === null) return '';
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return num.toString().replace(/[0-9]/g, (w) => bnDigits[parseInt(w, 10)]);
}

export function toEnglishDigits(num: number | string | undefined | null): string {
  if (num === undefined || num === null) return '';
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  let str = num.toString();
  bnDigits.forEach((digit, index) => {
    str = str.replace(new RegExp(digit, 'g'), index.toString());
  });
  return str;
}

export function getBanglaDate(dateStr: string): string {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-');
  const bnDay = toBanglaDigits(parseInt(day, 10).toString().padStart(2, '0'));
  const bnMonth = toBanglaDigits(parseInt(month, 10).toString().padStart(2, '0'));
  const bnYear = toBanglaDigits(year);
  return `${bnDay}-${bnMonth}-${bnYear}`;
}

export function getBanglaMonthYearLabel(ym: string): string {
  if (!ym || !ym.includes('-')) return '';
  const [yearStr, monthStr] = ym.split('-');
  const month = parseInt(monthStr, 10);
  const banglaMonths = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
  return `${banglaMonths[month - 1]} ${toBanglaDigits(yearStr)}`;
}

export function getBanglaNumberWords(num: number): string {
  if (num === 0) return 'শূন্য';
  
  const singleWords = ['', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়'];
  const teenWords = ['দশ', 'এগারো', 'বারো', 'তেরো', 'চৌদ্দ', 'পনেরো', 'ষোলো', 'সতেরো', 'আঠারো', 'উনিশ'];
  const doubleWords = ['', '', 'বিশ', 'ত্রিশ', 'চল্লিশ', 'পঞ্চাশ', 'ষাট', 'সত্তর', 'আশি', 'নব্বই'];

  const convertTens = (n: number): string => {
    if (n < 10) return singleWords[n];
    if (n >= 10 && n < 20) return teenWords[n - 10];
    const ten = Math.floor(n / 10);
    const unit = n % 10;
    return doubleWords[ten] + (unit > 0 ? ' ' + singleWords[unit] : '');
  };

  let wordStr = '';
  let tempNum = num;
  
  // Lac portion
  if (tempNum >= 100000) {
    const lac = Math.floor(tempNum / 100000);
    wordStr += convertTens(lac) + ' লক্ষ ';
    tempNum %= 100000;
  }

  // Thousand portion
  if (tempNum >= 1000) {
    const thousand = Math.floor(tempNum / 1000);
    wordStr += convertTens(thousand) + ' হাজার ';
    tempNum %= 1000;
  }
  
  // Hundred portion
  if (tempNum >= 100) {
    const hundred = Math.floor(tempNum / 100);
    wordStr += singleWords[hundred] + ' শত ';
    tempNum %= 100;
  }
  
  // Tens portion
  if (tempNum > 0) {
    wordStr += convertTens(tempNum);
  }
  
  return wordStr.trim() + ' টাকা মাত্র';
}

