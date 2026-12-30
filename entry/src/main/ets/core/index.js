// Generated from src/ by npm run build:core. See resources/rawfile/THIRD_PARTY_NOTICES.txt.
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/xmlchars/xml/1.0/ed5.js
var require_ed5 = __commonJS({
  "node_modules/xmlchars/xml/1.0/ed5.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.CHAR = "	\n\r -퟿-�𐀀-􏿿";
    exports.S = " 	\r\n";
    exports.NAME_START_CHAR = ":A-Z_a-zÀ-ÖØ-öø-˿Ͱ-ͽͿ-῿‌‍⁰-↏Ⰰ-⿯、-퟿豈-﷏ﷰ-�𐀀-󯿿";
    exports.NAME_CHAR = "-" + exports.NAME_START_CHAR + ".0-9·̀-ͯ‿-⁀";
    exports.CHAR_RE = new RegExp("^[" + exports.CHAR + "]$", "u");
    exports.S_RE = new RegExp("^[" + exports.S + "]+$", "u");
    exports.NAME_START_CHAR_RE = new RegExp("^[" + exports.NAME_START_CHAR + "]$", "u");
    exports.NAME_CHAR_RE = new RegExp("^[" + exports.NAME_CHAR + "]$", "u");
    exports.NAME_RE = new RegExp("^[" + exports.NAME_START_CHAR + "][" + exports.NAME_CHAR + "]*$", "u");
    exports.NMTOKEN_RE = new RegExp("^[" + exports.NAME_CHAR + "]+$", "u");
    var TAB = 9;
    var NL = 10;
    var CR = 13;
    var SPACE = 32;
    exports.S_LIST = [SPACE, NL, CR, TAB];
    function isChar(c) {
      return c >= SPACE && c <= 55295 || c === NL || c === CR || c === TAB || c >= 57344 && c <= 65533 || c >= 65536 && c <= 1114111;
    }
    exports.isChar = isChar;
    function isS(c) {
      return c === SPACE || c === NL || c === CR || c === TAB;
    }
    exports.isS = isS;
    function isNameStartChar(c) {
      return c >= 65 && c <= 90 || c >= 97 && c <= 122 || c === 58 || c === 95 || c === 8204 || c === 8205 || c >= 192 && c <= 214 || c >= 216 && c <= 246 || c >= 248 && c <= 767 || c >= 880 && c <= 893 || c >= 895 && c <= 8191 || c >= 8304 && c <= 8591 || c >= 11264 && c <= 12271 || c >= 12289 && c <= 55295 || c >= 63744 && c <= 64975 || c >= 65008 && c <= 65533 || c >= 65536 && c <= 983039;
    }
    exports.isNameStartChar = isNameStartChar;
    function isNameChar(c) {
      return isNameStartChar(c) || c >= 48 && c <= 57 || c === 45 || c === 46 || c === 183 || c >= 768 && c <= 879 || c >= 8255 && c <= 8256;
    }
    exports.isNameChar = isNameChar;
  }
});

// node_modules/xmlchars/xml/1.1/ed2.js
var require_ed2 = __commonJS({
  "node_modules/xmlchars/xml/1.1/ed2.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.CHAR = "-퟿-�𐀀-􏿿";
    exports.RESTRICTED_CHAR = "-\b\v\f---";
    exports.S = " 	\r\n";
    exports.NAME_START_CHAR = ":A-Z_a-zÀ-ÖØ-öø-˿Ͱ-ͽͿ-῿‌‍⁰-↏Ⰰ-⿯、-퟿豈-﷏ﷰ-�𐀀-󯿿";
    exports.NAME_CHAR = "-" + exports.NAME_START_CHAR + ".0-9·̀-ͯ‿-⁀";
    exports.CHAR_RE = new RegExp("^[" + exports.CHAR + "]$", "u");
    exports.RESTRICTED_CHAR_RE = new RegExp("^[" + exports.RESTRICTED_CHAR + "]$", "u");
    exports.S_RE = new RegExp("^[" + exports.S + "]+$", "u");
    exports.NAME_START_CHAR_RE = new RegExp("^[" + exports.NAME_START_CHAR + "]$", "u");
    exports.NAME_CHAR_RE = new RegExp("^[" + exports.NAME_CHAR + "]$", "u");
    exports.NAME_RE = new RegExp("^[" + exports.NAME_START_CHAR + "][" + exports.NAME_CHAR + "]*$", "u");
    exports.NMTOKEN_RE = new RegExp("^[" + exports.NAME_CHAR + "]+$", "u");
    var TAB = 9;
    var NL = 10;
    var CR = 13;
    var SPACE = 32;
    exports.S_LIST = [SPACE, NL, CR, TAB];
    function isChar(c) {
      return c >= 1 && c <= 55295 || c >= 57344 && c <= 65533 || c >= 65536 && c <= 1114111;
    }
    exports.isChar = isChar;
    function isRestrictedChar(c) {
      return c >= 1 && c <= 8 || c === 11 || c === 12 || c >= 14 && c <= 31 || c >= 127 && c <= 132 || c >= 134 && c <= 159;
    }
    exports.isRestrictedChar = isRestrictedChar;
    function isCharAndNotRestricted(c) {
      return c === 9 || c === 10 || c === 13 || c > 31 && c < 127 || c === 133 || c > 159 && c <= 55295 || c >= 57344 && c <= 65533 || c >= 65536 && c <= 1114111;
    }
    exports.isCharAndNotRestricted = isCharAndNotRestricted;
    function isS(c) {
      return c === SPACE || c === NL || c === CR || c === TAB;
    }
    exports.isS = isS;
    function isNameStartChar(c) {
      return c >= 65 && c <= 90 || c >= 97 && c <= 122 || c === 58 || c === 95 || c === 8204 || c === 8205 || c >= 192 && c <= 214 || c >= 216 && c <= 246 || c >= 248 && c <= 767 || c >= 880 && c <= 893 || c >= 895 && c <= 8191 || c >= 8304 && c <= 8591 || c >= 11264 && c <= 12271 || c >= 12289 && c <= 55295 || c >= 63744 && c <= 64975 || c >= 65008 && c <= 65533 || c >= 65536 && c <= 983039;
    }
    exports.isNameStartChar = isNameStartChar;
    function isNameChar(c) {
      return isNameStartChar(c) || c >= 48 && c <= 57 || c === 45 || c === 46 || c === 183 || c >= 768 && c <= 879 || c >= 8255 && c <= 8256;
    }
    exports.isNameChar = isNameChar;
  }
});

// node_modules/xmlchars/xmlns/1.0/ed3.js
var require_ed3 = __commonJS({
  "node_modules/xmlchars/xmlns/1.0/ed3.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.NC_NAME_START_CHAR = "A-Z_a-zÀ-ÖØ-öø-˿Ͱ-ͽͿ-῿‌-‍⁰-↏Ⰰ-⿯、-퟿豈-﷏ﷰ-�𐀀-󯿿";
    exports.NC_NAME_CHAR = "-" + exports.NC_NAME_START_CHAR + ".0-9·̀-ͯ‿-⁀";
    exports.NC_NAME_START_CHAR_RE = new RegExp("^[" + exports.NC_NAME_START_CHAR + "]$", "u");
    exports.NC_NAME_CHAR_RE = new RegExp("^[" + exports.NC_NAME_CHAR + "]$", "u");
    exports.NC_NAME_RE = new RegExp("^[" + exports.NC_NAME_START_CHAR + "][" + exports.NC_NAME_CHAR + "]*$", "u");
    function isNCNameStartChar(c) {
      return c >= 65 && c <= 90 || c === 95 || c >= 97 && c <= 122 || c >= 192 && c <= 214 || c >= 216 && c <= 246 || c >= 248 && c <= 767 || c >= 880 && c <= 893 || c >= 895 && c <= 8191 || c >= 8204 && c <= 8205 || c >= 8304 && c <= 8591 || c >= 11264 && c <= 12271 || c >= 12289 && c <= 55295 || c >= 63744 && c <= 64975 || c >= 65008 && c <= 65533 || c >= 65536 && c <= 983039;
    }
    exports.isNCNameStartChar = isNCNameStartChar;
    function isNCNameChar(c) {
      return isNCNameStartChar(c) || (c === 45 || c === 46 || c >= 48 && c <= 57 || c === 183 || c >= 768 && c <= 879 || c >= 8255 && c <= 8256);
    }
    exports.isNCNameChar = isNCNameChar;
  }
});

// node_modules/saxes/saxes.js
var require_saxes = __commonJS({
  "node_modules/saxes/saxes.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.SaxesParser = exports.EVENTS = void 0;
    var ed5 = require_ed5();
    var ed2 = require_ed2();
    var NSed3 = require_ed3();
    var isS = ed5.isS;
    var isChar10 = ed5.isChar;
    var isNameStartChar = ed5.isNameStartChar;
    var isNameChar = ed5.isNameChar;
    var S_LIST = ed5.S_LIST;
    var NAME_RE = ed5.NAME_RE;
    var isChar11 = ed2.isChar;
    var isNCNameStartChar = NSed3.isNCNameStartChar;
    var isNCNameChar = NSed3.isNCNameChar;
    var NC_NAME_RE = NSed3.NC_NAME_RE;
    var XML_NAMESPACE = "http://www.w3.org/XML/1998/namespace";
    var XMLNS_NAMESPACE = "http://www.w3.org/2000/xmlns/";
    var rootNS = {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment
      __proto__: null,
      xml: XML_NAMESPACE,
      xmlns: XMLNS_NAMESPACE
    };
    var XML_ENTITIES = {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment
      __proto__: null,
      amp: "&",
      gt: ">",
      lt: "<",
      quot: '"',
      apos: "'"
    };
    var EOC = -1;
    var NL_LIKE = -2;
    var S_BEGIN = 0;
    var S_BEGIN_WHITESPACE = 1;
    var S_DOCTYPE = 2;
    var S_DOCTYPE_QUOTE = 3;
    var S_DTD = 4;
    var S_DTD_QUOTED = 5;
    var S_DTD_OPEN_WAKA = 6;
    var S_DTD_OPEN_WAKA_BANG = 7;
    var S_DTD_COMMENT = 8;
    var S_DTD_COMMENT_ENDING = 9;
    var S_DTD_COMMENT_ENDED = 10;
    var S_DTD_PI = 11;
    var S_DTD_PI_ENDING = 12;
    var S_TEXT = 13;
    var S_ENTITY = 14;
    var S_OPEN_WAKA = 15;
    var S_OPEN_WAKA_BANG = 16;
    var S_COMMENT = 17;
    var S_COMMENT_ENDING = 18;
    var S_COMMENT_ENDED = 19;
    var S_CDATA = 20;
    var S_CDATA_ENDING = 21;
    var S_CDATA_ENDING_2 = 22;
    var S_PI_FIRST_CHAR = 23;
    var S_PI_REST = 24;
    var S_PI_BODY = 25;
    var S_PI_ENDING = 26;
    var S_XML_DECL_NAME_START = 27;
    var S_XML_DECL_NAME = 28;
    var S_XML_DECL_EQ = 29;
    var S_XML_DECL_VALUE_START = 30;
    var S_XML_DECL_VALUE = 31;
    var S_XML_DECL_SEPARATOR = 32;
    var S_XML_DECL_ENDING = 33;
    var S_OPEN_TAG = 34;
    var S_OPEN_TAG_SLASH = 35;
    var S_ATTRIB = 36;
    var S_ATTRIB_NAME = 37;
    var S_ATTRIB_NAME_SAW_WHITE = 38;
    var S_ATTRIB_VALUE = 39;
    var S_ATTRIB_VALUE_QUOTED = 40;
    var S_ATTRIB_VALUE_CLOSED = 41;
    var S_ATTRIB_VALUE_UNQUOTED = 42;
    var S_CLOSE_TAG = 43;
    var S_CLOSE_TAG_SAW_WHITE = 44;
    var TAB = 9;
    var NL = 10;
    var CR = 13;
    var SPACE = 32;
    var BANG = 33;
    var DQUOTE = 34;
    var AMP = 38;
    var SQUOTE = 39;
    var MINUS = 45;
    var FORWARD_SLASH = 47;
    var SEMICOLON = 59;
    var LESS = 60;
    var EQUAL = 61;
    var GREATER = 62;
    var QUESTION = 63;
    var OPEN_BRACKET = 91;
    var CLOSE_BRACKET = 93;
    var NEL = 133;
    var LS = 8232;
    var isQuote = (c) => c === DQUOTE || c === SQUOTE;
    var QUOTES = [DQUOTE, SQUOTE];
    var DOCTYPE_TERMINATOR = [...QUOTES, OPEN_BRACKET, GREATER];
    var DTD_TERMINATOR = [...QUOTES, LESS, CLOSE_BRACKET];
    var XML_DECL_NAME_TERMINATOR = [EQUAL, QUESTION, ...S_LIST];
    var ATTRIB_VALUE_UNQUOTED_TERMINATOR = [...S_LIST, GREATER, AMP, LESS];
    function nsPairCheck(parser, prefix, uri) {
      switch (prefix) {
        case "xml":
          if (uri !== XML_NAMESPACE) {
            parser.fail(`xml prefix must be bound to ${XML_NAMESPACE}.`);
          }
          break;
        case "xmlns":
          if (uri !== XMLNS_NAMESPACE) {
            parser.fail(`xmlns prefix must be bound to ${XMLNS_NAMESPACE}.`);
          }
          break;
        default:
      }
      switch (uri) {
        case XMLNS_NAMESPACE:
          parser.fail(prefix === "" ? `the default namespace may not be set to ${uri}.` : `may not assign a prefix (even "xmlns") to the URI ${XMLNS_NAMESPACE}.`);
          break;
        case XML_NAMESPACE:
          switch (prefix) {
            case "xml":
              break;
            case "":
              parser.fail(`the default namespace may not be set to ${uri}.`);
              break;
            default:
              parser.fail("may not assign the xml namespace to another prefix.");
          }
          break;
        default:
      }
    }
    function nsMappingCheck(parser, mapping) {
      for (const local of Object.keys(mapping)) {
        nsPairCheck(parser, local, mapping[local]);
      }
    }
    var isNCName = (name2) => NC_NAME_RE.test(name2);
    var isName = (name2) => NAME_RE.test(name2);
    var FORBIDDEN_START = 0;
    var FORBIDDEN_BRACKET = 1;
    var FORBIDDEN_BRACKET_BRACKET = 2;
    exports.EVENTS = [
      "xmldecl",
      "text",
      "processinginstruction",
      "doctype",
      "comment",
      "opentagstart",
      "attribute",
      "opentag",
      "closetag",
      "cdata",
      "error",
      "end",
      "ready"
    ];
    var EVENT_NAME_TO_HANDLER_NAME = {
      xmldecl: "xmldeclHandler",
      text: "textHandler",
      processinginstruction: "piHandler",
      doctype: "doctypeHandler",
      comment: "commentHandler",
      opentagstart: "openTagStartHandler",
      attribute: "attributeHandler",
      opentag: "openTagHandler",
      closetag: "closeTagHandler",
      cdata: "cdataHandler",
      error: "errorHandler",
      end: "endHandler",
      ready: "readyHandler"
    };
    var SaxesParser2 = class {
      /**
       * @param opt The parser options.
       */
      constructor(opt) {
        this.opt = opt !== null && opt !== void 0 ? opt : {};
        this.fragmentOpt = !!this.opt.fragment;
        const xmlnsOpt = this.xmlnsOpt = !!this.opt.xmlns;
        this.trackPosition = this.opt.position !== false;
        this.fileName = this.opt.fileName;
        if (xmlnsOpt) {
          this.nameStartCheck = isNCNameStartChar;
          this.nameCheck = isNCNameChar;
          this.isName = isNCName;
          this.processAttribs = this.processAttribsNS;
          this.pushAttrib = this.pushAttribNS;
          this.ns = Object.assign({ __proto__: null }, rootNS);
          const additional = this.opt.additionalNamespaces;
          if (additional != null) {
            nsMappingCheck(this, additional);
            Object.assign(this.ns, additional);
          }
        } else {
          this.nameStartCheck = isNameStartChar;
          this.nameCheck = isNameChar;
          this.isName = isName;
          this.processAttribs = this.processAttribsPlain;
          this.pushAttrib = this.pushAttribPlain;
        }
        this.stateTable = [
          /* eslint-disable @typescript-eslint/unbound-method */
          this.sBegin,
          this.sBeginWhitespace,
          this.sDoctype,
          this.sDoctypeQuote,
          this.sDTD,
          this.sDTDQuoted,
          this.sDTDOpenWaka,
          this.sDTDOpenWakaBang,
          this.sDTDComment,
          this.sDTDCommentEnding,
          this.sDTDCommentEnded,
          this.sDTDPI,
          this.sDTDPIEnding,
          this.sText,
          this.sEntity,
          this.sOpenWaka,
          this.sOpenWakaBang,
          this.sComment,
          this.sCommentEnding,
          this.sCommentEnded,
          this.sCData,
          this.sCDataEnding,
          this.sCDataEnding2,
          this.sPIFirstChar,
          this.sPIRest,
          this.sPIBody,
          this.sPIEnding,
          this.sXMLDeclNameStart,
          this.sXMLDeclName,
          this.sXMLDeclEq,
          this.sXMLDeclValueStart,
          this.sXMLDeclValue,
          this.sXMLDeclSeparator,
          this.sXMLDeclEnding,
          this.sOpenTag,
          this.sOpenTagSlash,
          this.sAttrib,
          this.sAttribName,
          this.sAttribNameSawWhite,
          this.sAttribValue,
          this.sAttribValueQuoted,
          this.sAttribValueClosed,
          this.sAttribValueUnquoted,
          this.sCloseTag,
          this.sCloseTagSawWhite
          /* eslint-enable @typescript-eslint/unbound-method */
        ];
        this._init();
      }
      /**
       * Indicates whether or not the parser is closed. If ``true``, wait for
       * the ``ready`` event to write again.
       */
      get closed() {
        return this._closed;
      }
      _init() {
        var _a;
        this.openWakaBang = "";
        this.text = "";
        this.name = "";
        this.piTarget = "";
        this.entity = "";
        this.q = null;
        this.tags = [];
        this.tag = null;
        this.topNS = null;
        this.chunk = "";
        this.chunkPosition = 0;
        this.i = 0;
        this.prevI = 0;
        this.carriedFromPrevious = void 0;
        this.forbiddenState = FORBIDDEN_START;
        this.attribList = [];
        const { fragmentOpt } = this;
        this.state = fragmentOpt ? S_TEXT : S_BEGIN;
        this.reportedTextBeforeRoot = this.reportedTextAfterRoot = this.closedRoot = this.sawRoot = fragmentOpt;
        this.xmlDeclPossible = !fragmentOpt;
        this.xmlDeclExpects = ["version"];
        this.entityReturnState = void 0;
        let { defaultXMLVersion } = this.opt;
        if (defaultXMLVersion === void 0) {
          if (this.opt.forceXMLVersion === true) {
            throw new Error("forceXMLVersion set but defaultXMLVersion is not set");
          }
          defaultXMLVersion = "1.0";
        }
        this.setXMLVersion(defaultXMLVersion);
        this.positionAtNewLine = 0;
        this.doctype = false;
        this._closed = false;
        this.xmlDecl = {
          version: void 0,
          encoding: void 0,
          standalone: void 0
        };
        this.line = 1;
        this.column = 0;
        this.ENTITIES = Object.create(XML_ENTITIES);
        (_a = this.readyHandler) === null || _a === void 0 ? void 0 : _a.call(this);
      }
      /**
       * The stream position the parser is currently looking at. This field is
       * zero-based.
       *
       * This field is not based on counting Unicode characters but is to be
       * interpreted as a plain index into a JavaScript string.
       */
      get position() {
        return this.chunkPosition + this.i;
      }
      /**
       * The column number of the next character to be read by the parser.  *
       * This field is zero-based. (The first column in a line is 0.)
       *
       * This field reports the index at which the next character would be in the
       * line if the line were represented as a JavaScript string.  Note that this
       * *can* be different to a count based on the number of *Unicode characters*
       * due to how JavaScript handles astral plane characters.
       *
       * See [[column]] for a number that corresponds to a count of Unicode
       * characters.
       */
      get columnIndex() {
        return this.position - this.positionAtNewLine;
      }
      /**
       * Set an event listener on an event. The parser supports one handler per
       * event type. If you try to set an event handler over an existing handler,
       * the old handler is silently overwritten.
       *
       * @param name The event to listen to.
       *
       * @param handler The handler to set.
       */
      on(name2, handler) {
        this[EVENT_NAME_TO_HANDLER_NAME[name2]] = handler;
      }
      /**
       * Unset an event handler.
       *
       * @parma name The event to stop listening to.
       */
      off(name2) {
        this[EVENT_NAME_TO_HANDLER_NAME[name2]] = void 0;
      }
      /**
       * Make an error object. The error object will have a message that contains
       * the ``fileName`` option passed at the creation of the parser. If position
       * tracking was turned on, it will also have line and column number
       * information.
       *
       * @param message The message describing the error to report.
       *
       * @returns An error object with a properly formatted message.
       */
      makeError(message) {
        var _a;
        let msg = (_a = this.fileName) !== null && _a !== void 0 ? _a : "";
        if (this.trackPosition) {
          if (msg.length > 0) {
            msg += ":";
          }
          msg += `${this.line}:${this.column}`;
        }
        if (msg.length > 0) {
          msg += ": ";
        }
        return new Error(msg + message);
      }
      /**
       * Report a parsing error. This method is made public so that client code may
       * check for issues that are outside the scope of this project and can report
       * errors.
       *
       * @param message The error to report.
       *
       * @returns this
       */
      fail(message) {
        const err = this.makeError(message);
        const handler = this.errorHandler;
        if (handler === void 0) {
          throw err;
        } else {
          handler(err);
        }
        return this;
      }
      /**
       * Write a XML data to the parser.
       *
       * @param chunk The XML data to write.
       *
       * @returns this
       */
      // We do need object for the type here. Yes, it often causes problems
      // but not in this case.
      write(chunk) {
        if (this.closed) {
          return this.fail("cannot write after close; assign an onready handler.");
        }
        let end = false;
        if (chunk === null) {
          end = true;
          chunk = "";
        } else if (typeof chunk === "object") {
          chunk = chunk.toString();
        }
        if (this.carriedFromPrevious !== void 0) {
          chunk = `${this.carriedFromPrevious}${chunk}`;
          this.carriedFromPrevious = void 0;
        }
        let limit = chunk.length;
        const lastCode = chunk.charCodeAt(limit - 1);
        if (!end && // A trailing CR or surrogate must be carried over to the next
        // chunk.
        (lastCode === CR || lastCode >= 55296 && lastCode <= 56319)) {
          this.carriedFromPrevious = chunk[limit - 1];
          limit--;
          chunk = chunk.slice(0, limit);
        }
        const { stateTable } = this;
        this.chunk = chunk;
        this.i = 0;
        while (this.i < limit) {
          stateTable[this.state].call(this);
        }
        this.chunkPosition += limit;
        return end ? this.end() : this;
      }
      /**
       * Close the current stream. Perform final well-formedness checks and reset
       * the parser tstate.
       *
       * @returns this
       */
      close() {
        return this.write(null);
      }
      /**
       * Get a single code point out of the current chunk. This updates the current
       * position if we do position tracking.
       *
       * This is the algorithm to use for XML 1.0.
       *
       * @returns The character read.
       */
      getCode10() {
        const { chunk, i } = this;
        this.prevI = i;
        this.i = i + 1;
        if (i >= chunk.length) {
          return EOC;
        }
        const code = chunk.charCodeAt(i);
        this.column++;
        if (code < 55296) {
          if (code >= SPACE || code === TAB) {
            return code;
          }
          switch (code) {
            case NL:
              this.line++;
              this.column = 0;
              this.positionAtNewLine = this.position;
              return NL;
            case CR:
              if (chunk.charCodeAt(i + 1) === NL) {
                this.i = i + 2;
              }
              this.line++;
              this.column = 0;
              this.positionAtNewLine = this.position;
              return NL_LIKE;
            default:
              this.fail("disallowed character.");
              return code;
          }
        }
        if (code > 56319) {
          if (!(code >= 57344 && code <= 65533)) {
            this.fail("disallowed character.");
          }
          return code;
        }
        const final = 65536 + (code - 55296) * 1024 + (chunk.charCodeAt(i + 1) - 56320);
        this.i = i + 2;
        if (final > 1114111) {
          this.fail("disallowed character.");
        }
        return final;
      }
      /**
       * Get a single code point out of the current chunk. This updates the current
       * position if we do position tracking.
       *
       * This is the algorithm to use for XML 1.1.
       *
       * @returns {number} The character read.
       */
      getCode11() {
        const { chunk, i } = this;
        this.prevI = i;
        this.i = i + 1;
        if (i >= chunk.length) {
          return EOC;
        }
        const code = chunk.charCodeAt(i);
        this.column++;
        if (code < 55296) {
          if (code > 31 && code < 127 || code > 159 && code !== LS || code === TAB) {
            return code;
          }
          switch (code) {
            case NL:
              this.line++;
              this.column = 0;
              this.positionAtNewLine = this.position;
              return NL;
            case CR: {
              const next = chunk.charCodeAt(i + 1);
              if (next === NL || next === NEL) {
                this.i = i + 2;
              }
            }
            /* yes, fall through */
            case NEL:
            // 0x85
            case LS:
              this.line++;
              this.column = 0;
              this.positionAtNewLine = this.position;
              return NL_LIKE;
            default:
              this.fail("disallowed character.");
              return code;
          }
        }
        if (code > 56319) {
          if (!(code >= 57344 && code <= 65533)) {
            this.fail("disallowed character.");
          }
          return code;
        }
        const final = 65536 + (code - 55296) * 1024 + (chunk.charCodeAt(i + 1) - 56320);
        this.i = i + 2;
        if (final > 1114111) {
          this.fail("disallowed character.");
        }
        return final;
      }
      /**
       * Like ``getCode`` but with the return value normalized so that ``NL`` is
       * returned for ``NL_LIKE``.
       */
      getCodeNorm() {
        const c = this.getCode();
        return c === NL_LIKE ? NL : c;
      }
      unget() {
        this.i = this.prevI;
        this.column--;
      }
      /**
       * Capture characters into a buffer until encountering one of a set of
       * characters.
       *
       * @param chars An array of codepoints. Encountering a character in the array
       * ends the capture. (``chars`` may safely contain ``NL``.)
       *
       * @return The character code that made the capture end, or ``EOC`` if we hit
       * the end of the chunk. The return value cannot be NL_LIKE: NL is returned
       * instead.
       */
      captureTo(chars) {
        let { i: start } = this;
        const { chunk } = this;
        while (true) {
          const c = this.getCode();
          const isNLLike = c === NL_LIKE;
          const final = isNLLike ? NL : c;
          if (final === EOC || chars.includes(final)) {
            this.text += chunk.slice(start, this.prevI);
            return final;
          }
          if (isNLLike) {
            this.text += `${chunk.slice(start, this.prevI)}
`;
            start = this.i;
          }
        }
      }
      /**
       * Capture characters into a buffer until encountering a character.
       *
       * @param char The codepoint that ends the capture. **NOTE ``char`` MAY NOT
       * CONTAIN ``NL``.** Passing ``NL`` will result in buggy behavior.
       *
       * @return ``true`` if we ran into the character. Otherwise, we ran into the
       * end of the current chunk.
       */
      captureToChar(char) {
        let { i: start } = this;
        const { chunk } = this;
        while (true) {
          let c = this.getCode();
          switch (c) {
            case NL_LIKE:
              this.text += `${chunk.slice(start, this.prevI)}
`;
              start = this.i;
              c = NL;
              break;
            case EOC:
              this.text += chunk.slice(start);
              return false;
            default:
          }
          if (c === char) {
            this.text += chunk.slice(start, this.prevI);
            return true;
          }
        }
      }
      /**
       * Capture characters that satisfy ``isNameChar`` into the ``name`` field of
       * this parser.
       *
       * @return The character code that made the test fail, or ``EOC`` if we hit
       * the end of the chunk. The return value cannot be NL_LIKE: NL is returned
       * instead.
       */
      captureNameChars() {
        const { chunk, i: start } = this;
        while (true) {
          const c = this.getCode();
          if (c === EOC) {
            this.name += chunk.slice(start);
            return EOC;
          }
          if (!isNameChar(c)) {
            this.name += chunk.slice(start, this.prevI);
            return c === NL_LIKE ? NL : c;
          }
        }
      }
      /**
       * Skip white spaces.
       *
       * @return The character that ended the skip, or ``EOC`` if we hit
       * the end of the chunk. The return value cannot be NL_LIKE: NL is returned
       * instead.
       */
      skipSpaces() {
        while (true) {
          const c = this.getCodeNorm();
          if (c === EOC || !isS(c)) {
            return c;
          }
        }
      }
      setXMLVersion(version) {
        this.currentXMLVersion = version;
        if (version === "1.0") {
          this.isChar = isChar10;
          this.getCode = this.getCode10;
        } else {
          this.isChar = isChar11;
          this.getCode = this.getCode11;
        }
      }
      // STATE ENGINE METHODS
      // This needs to be a state separate from S_BEGIN_WHITESPACE because we want
      // to be sure never to come back to this state later.
      sBegin() {
        if (this.chunk.charCodeAt(0) === 65279) {
          this.i++;
          this.column++;
        }
        this.state = S_BEGIN_WHITESPACE;
      }
      sBeginWhitespace() {
        const iBefore = this.i;
        const c = this.skipSpaces();
        if (this.prevI !== iBefore) {
          this.xmlDeclPossible = false;
        }
        switch (c) {
          case LESS:
            this.state = S_OPEN_WAKA;
            if (this.text.length !== 0) {
              throw new Error("no-empty text at start");
            }
            break;
          case EOC:
            break;
          default:
            this.unget();
            this.state = S_TEXT;
            this.xmlDeclPossible = false;
        }
      }
      sDoctype() {
        var _a;
        const c = this.captureTo(DOCTYPE_TERMINATOR);
        switch (c) {
          case GREATER: {
            (_a = this.doctypeHandler) === null || _a === void 0 ? void 0 : _a.call(this, this.text);
            this.text = "";
            this.state = S_TEXT;
            this.doctype = true;
            break;
          }
          case EOC:
            break;
          default:
            this.text += String.fromCodePoint(c);
            if (c === OPEN_BRACKET) {
              this.state = S_DTD;
            } else if (isQuote(c)) {
              this.state = S_DOCTYPE_QUOTE;
              this.q = c;
            }
        }
      }
      sDoctypeQuote() {
        const q = this.q;
        if (this.captureToChar(q)) {
          this.text += String.fromCodePoint(q);
          this.q = null;
          this.state = S_DOCTYPE;
        }
      }
      sDTD() {
        const c = this.captureTo(DTD_TERMINATOR);
        if (c === EOC) {
          return;
        }
        this.text += String.fromCodePoint(c);
        if (c === CLOSE_BRACKET) {
          this.state = S_DOCTYPE;
        } else if (c === LESS) {
          this.state = S_DTD_OPEN_WAKA;
        } else if (isQuote(c)) {
          this.state = S_DTD_QUOTED;
          this.q = c;
        }
      }
      sDTDQuoted() {
        const q = this.q;
        if (this.captureToChar(q)) {
          this.text += String.fromCodePoint(q);
          this.state = S_DTD;
          this.q = null;
        }
      }
      sDTDOpenWaka() {
        const c = this.getCodeNorm();
        this.text += String.fromCodePoint(c);
        switch (c) {
          case BANG:
            this.state = S_DTD_OPEN_WAKA_BANG;
            this.openWakaBang = "";
            break;
          case QUESTION:
            this.state = S_DTD_PI;
            break;
          default:
            this.state = S_DTD;
        }
      }
      sDTDOpenWakaBang() {
        const char = String.fromCodePoint(this.getCodeNorm());
        const owb = this.openWakaBang += char;
        this.text += char;
        if (owb !== "-") {
          this.state = owb === "--" ? S_DTD_COMMENT : S_DTD;
          this.openWakaBang = "";
        }
      }
      sDTDComment() {
        if (this.captureToChar(MINUS)) {
          this.text += "-";
          this.state = S_DTD_COMMENT_ENDING;
        }
      }
      sDTDCommentEnding() {
        const c = this.getCodeNorm();
        this.text += String.fromCodePoint(c);
        this.state = c === MINUS ? S_DTD_COMMENT_ENDED : S_DTD_COMMENT;
      }
      sDTDCommentEnded() {
        const c = this.getCodeNorm();
        this.text += String.fromCodePoint(c);
        if (c === GREATER) {
          this.state = S_DTD;
        } else {
          this.fail("malformed comment.");
          this.state = S_DTD_COMMENT;
        }
      }
      sDTDPI() {
        if (this.captureToChar(QUESTION)) {
          this.text += "?";
          this.state = S_DTD_PI_ENDING;
        }
      }
      sDTDPIEnding() {
        const c = this.getCodeNorm();
        this.text += String.fromCodePoint(c);
        if (c === GREATER) {
          this.state = S_DTD;
        }
      }
      sText() {
        if (this.tags.length !== 0) {
          this.handleTextInRoot();
        } else {
          this.handleTextOutsideRoot();
        }
      }
      sEntity() {
        let { i: start } = this;
        const { chunk } = this;
        loop:
          while (true) {
            switch (this.getCode()) {
              case NL_LIKE:
                this.entity += `${chunk.slice(start, this.prevI)}
`;
                start = this.i;
                break;
              case SEMICOLON: {
                const { entityReturnState } = this;
                const entity = this.entity + chunk.slice(start, this.prevI);
                this.state = entityReturnState;
                let parsed;
                if (entity === "") {
                  this.fail("empty entity name.");
                  parsed = "&;";
                } else {
                  parsed = this.parseEntity(entity);
                  this.entity = "";
                }
                if (entityReturnState !== S_TEXT || this.textHandler !== void 0) {
                  this.text += parsed;
                }
                break loop;
              }
              case EOC:
                this.entity += chunk.slice(start);
                break loop;
              default:
            }
          }
      }
      sOpenWaka() {
        const c = this.getCode();
        if (isNameStartChar(c)) {
          this.state = S_OPEN_TAG;
          this.unget();
          this.xmlDeclPossible = false;
        } else {
          switch (c) {
            case FORWARD_SLASH:
              this.state = S_CLOSE_TAG;
              this.xmlDeclPossible = false;
              break;
            case BANG:
              this.state = S_OPEN_WAKA_BANG;
              this.openWakaBang = "";
              this.xmlDeclPossible = false;
              break;
            case QUESTION:
              this.state = S_PI_FIRST_CHAR;
              break;
            default:
              this.fail("disallowed character in tag name");
              this.state = S_TEXT;
              this.xmlDeclPossible = false;
          }
        }
      }
      sOpenWakaBang() {
        this.openWakaBang += String.fromCodePoint(this.getCodeNorm());
        switch (this.openWakaBang) {
          case "[CDATA[":
            if (!this.sawRoot && !this.reportedTextBeforeRoot) {
              this.fail("text data outside of root node.");
              this.reportedTextBeforeRoot = true;
            }
            if (this.closedRoot && !this.reportedTextAfterRoot) {
              this.fail("text data outside of root node.");
              this.reportedTextAfterRoot = true;
            }
            this.state = S_CDATA;
            this.openWakaBang = "";
            break;
          case "--":
            this.state = S_COMMENT;
            this.openWakaBang = "";
            break;
          case "DOCTYPE":
            this.state = S_DOCTYPE;
            if (this.doctype || this.sawRoot) {
              this.fail("inappropriately located doctype declaration.");
            }
            this.openWakaBang = "";
            break;
          default:
            if (this.openWakaBang.length >= 7) {
              this.fail("incorrect syntax.");
            }
        }
      }
      sComment() {
        if (this.captureToChar(MINUS)) {
          this.state = S_COMMENT_ENDING;
        }
      }
      sCommentEnding() {
        var _a;
        const c = this.getCodeNorm();
        if (c === MINUS) {
          this.state = S_COMMENT_ENDED;
          (_a = this.commentHandler) === null || _a === void 0 ? void 0 : _a.call(this, this.text);
          this.text = "";
        } else {
          this.text += `-${String.fromCodePoint(c)}`;
          this.state = S_COMMENT;
        }
      }
      sCommentEnded() {
        const c = this.getCodeNorm();
        if (c !== GREATER) {
          this.fail("malformed comment.");
          this.text += `--${String.fromCodePoint(c)}`;
          this.state = S_COMMENT;
        } else {
          this.state = S_TEXT;
        }
      }
      sCData() {
        if (this.captureToChar(CLOSE_BRACKET)) {
          this.state = S_CDATA_ENDING;
        }
      }
      sCDataEnding() {
        const c = this.getCodeNorm();
        if (c === CLOSE_BRACKET) {
          this.state = S_CDATA_ENDING_2;
        } else {
          this.text += `]${String.fromCodePoint(c)}`;
          this.state = S_CDATA;
        }
      }
      sCDataEnding2() {
        var _a;
        const c = this.getCodeNorm();
        switch (c) {
          case GREATER: {
            (_a = this.cdataHandler) === null || _a === void 0 ? void 0 : _a.call(this, this.text);
            this.text = "";
            this.state = S_TEXT;
            break;
          }
          case CLOSE_BRACKET:
            this.text += "]";
            break;
          default:
            this.text += `]]${String.fromCodePoint(c)}`;
            this.state = S_CDATA;
        }
      }
      // We need this separate state to check the first character fo the pi target
      // with this.nameStartCheck which allows less characters than this.nameCheck.
      sPIFirstChar() {
        const c = this.getCodeNorm();
        if (this.nameStartCheck(c)) {
          this.piTarget += String.fromCodePoint(c);
          this.state = S_PI_REST;
        } else if (c === QUESTION || isS(c)) {
          this.fail("processing instruction without a target.");
          this.state = c === QUESTION ? S_PI_ENDING : S_PI_BODY;
        } else {
          this.fail("disallowed character in processing instruction name.");
          this.piTarget += String.fromCodePoint(c);
          this.state = S_PI_REST;
        }
      }
      sPIRest() {
        const { chunk, i: start } = this;
        while (true) {
          const c = this.getCodeNorm();
          if (c === EOC) {
            this.piTarget += chunk.slice(start);
            return;
          }
          if (!this.nameCheck(c)) {
            this.piTarget += chunk.slice(start, this.prevI);
            const isQuestion = c === QUESTION;
            if (isQuestion || isS(c)) {
              if (this.piTarget === "xml") {
                if (!this.xmlDeclPossible) {
                  this.fail("an XML declaration must be at the start of the document.");
                }
                this.state = isQuestion ? S_XML_DECL_ENDING : S_XML_DECL_NAME_START;
              } else {
                this.state = isQuestion ? S_PI_ENDING : S_PI_BODY;
              }
            } else {
              this.fail("disallowed character in processing instruction name.");
              this.piTarget += String.fromCodePoint(c);
            }
            break;
          }
        }
      }
      sPIBody() {
        if (this.text.length === 0) {
          const c = this.getCodeNorm();
          if (c === QUESTION) {
            this.state = S_PI_ENDING;
          } else if (!isS(c)) {
            this.text = String.fromCodePoint(c);
          }
        } else if (this.captureToChar(QUESTION)) {
          this.state = S_PI_ENDING;
        }
      }
      sPIEnding() {
        var _a;
        const c = this.getCodeNorm();
        if (c === GREATER) {
          const { piTarget } = this;
          if (piTarget.toLowerCase() === "xml") {
            this.fail("the XML declaration must appear at the start of the document.");
          }
          (_a = this.piHandler) === null || _a === void 0 ? void 0 : _a.call(this, {
            target: piTarget,
            body: this.text
          });
          this.piTarget = this.text = "";
          this.state = S_TEXT;
        } else if (c === QUESTION) {
          this.text += "?";
        } else {
          this.text += `?${String.fromCodePoint(c)}`;
          this.state = S_PI_BODY;
        }
        this.xmlDeclPossible = false;
      }
      sXMLDeclNameStart() {
        const c = this.skipSpaces();
        if (c === QUESTION) {
          this.state = S_XML_DECL_ENDING;
          return;
        }
        if (c !== EOC) {
          this.state = S_XML_DECL_NAME;
          this.name = String.fromCodePoint(c);
        }
      }
      sXMLDeclName() {
        const c = this.captureTo(XML_DECL_NAME_TERMINATOR);
        if (c === QUESTION) {
          this.state = S_XML_DECL_ENDING;
          this.name += this.text;
          this.text = "";
          this.fail("XML declaration is incomplete.");
          return;
        }
        if (!(isS(c) || c === EQUAL)) {
          return;
        }
        this.name += this.text;
        this.text = "";
        if (!this.xmlDeclExpects.includes(this.name)) {
          switch (this.name.length) {
            case 0:
              this.fail("did not expect any more name/value pairs.");
              break;
            case 1:
              this.fail(`expected the name ${this.xmlDeclExpects[0]}.`);
              break;
            default:
              this.fail(`expected one of ${this.xmlDeclExpects.join(", ")}`);
          }
        }
        this.state = c === EQUAL ? S_XML_DECL_VALUE_START : S_XML_DECL_EQ;
      }
      sXMLDeclEq() {
        const c = this.getCodeNorm();
        if (c === QUESTION) {
          this.state = S_XML_DECL_ENDING;
          this.fail("XML declaration is incomplete.");
          return;
        }
        if (isS(c)) {
          return;
        }
        if (c !== EQUAL) {
          this.fail("value required.");
        }
        this.state = S_XML_DECL_VALUE_START;
      }
      sXMLDeclValueStart() {
        const c = this.getCodeNorm();
        if (c === QUESTION) {
          this.state = S_XML_DECL_ENDING;
          this.fail("XML declaration is incomplete.");
          return;
        }
        if (isS(c)) {
          return;
        }
        if (!isQuote(c)) {
          this.fail("value must be quoted.");
          this.q = SPACE;
        } else {
          this.q = c;
        }
        this.state = S_XML_DECL_VALUE;
      }
      sXMLDeclValue() {
        const c = this.captureTo([this.q, QUESTION]);
        if (c === QUESTION) {
          this.state = S_XML_DECL_ENDING;
          this.text = "";
          this.fail("XML declaration is incomplete.");
          return;
        }
        if (c === EOC) {
          return;
        }
        const value2 = this.text;
        this.text = "";
        switch (this.name) {
          case "version": {
            this.xmlDeclExpects = ["encoding", "standalone"];
            const version = value2;
            this.xmlDecl.version = version;
            if (!/^1\.[0-9]+$/.test(version)) {
              this.fail("version number must match /^1\\.[0-9]+$/.");
            } else if (!this.opt.forceXMLVersion) {
              this.setXMLVersion(version);
            }
            break;
          }
          case "encoding":
            if (!/^[A-Za-z][A-Za-z0-9._-]*$/.test(value2)) {
              this.fail("encoding value must match /^[A-Za-z0-9][A-Za-z0-9._-]*$/.");
            }
            this.xmlDeclExpects = ["standalone"];
            this.xmlDecl.encoding = value2;
            break;
          case "standalone":
            if (value2 !== "yes" && value2 !== "no") {
              this.fail('standalone value must match "yes" or "no".');
            }
            this.xmlDeclExpects = [];
            this.xmlDecl.standalone = value2;
            break;
          default:
        }
        this.name = "";
        this.state = S_XML_DECL_SEPARATOR;
      }
      sXMLDeclSeparator() {
        const c = this.getCodeNorm();
        if (c === QUESTION) {
          this.state = S_XML_DECL_ENDING;
          return;
        }
        if (!isS(c)) {
          this.fail("whitespace required.");
          this.unget();
        }
        this.state = S_XML_DECL_NAME_START;
      }
      sXMLDeclEnding() {
        var _a;
        const c = this.getCodeNorm();
        if (c === GREATER) {
          if (this.piTarget !== "xml") {
            this.fail("processing instructions are not allowed before root.");
          } else if (this.name !== "version" && this.xmlDeclExpects.includes("version")) {
            this.fail("XML declaration must contain a version.");
          }
          (_a = this.xmldeclHandler) === null || _a === void 0 ? void 0 : _a.call(this, this.xmlDecl);
          this.name = "";
          this.piTarget = this.text = "";
          this.state = S_TEXT;
        } else {
          this.fail("The character ? is disallowed anywhere in XML declarations.");
        }
        this.xmlDeclPossible = false;
      }
      sOpenTag() {
        var _a;
        const c = this.captureNameChars();
        if (c === EOC) {
          return;
        }
        const tag = this.tag = {
          name: this.name,
          attributes: /* @__PURE__ */ Object.create(null)
        };
        this.name = "";
        if (this.xmlnsOpt) {
          this.topNS = tag.ns = /* @__PURE__ */ Object.create(null);
        }
        (_a = this.openTagStartHandler) === null || _a === void 0 ? void 0 : _a.call(this, tag);
        this.sawRoot = true;
        if (!this.fragmentOpt && this.closedRoot) {
          this.fail("documents may contain only one root.");
        }
        switch (c) {
          case GREATER:
            this.openTag();
            break;
          case FORWARD_SLASH:
            this.state = S_OPEN_TAG_SLASH;
            break;
          default:
            if (!isS(c)) {
              this.fail("disallowed character in tag name.");
            }
            this.state = S_ATTRIB;
        }
      }
      sOpenTagSlash() {
        if (this.getCode() === GREATER) {
          this.openSelfClosingTag();
        } else {
          this.fail("forward-slash in opening tag not followed by >.");
          this.state = S_ATTRIB;
        }
      }
      sAttrib() {
        const c = this.skipSpaces();
        if (c === EOC) {
          return;
        }
        if (isNameStartChar(c)) {
          this.unget();
          this.state = S_ATTRIB_NAME;
        } else if (c === GREATER) {
          this.openTag();
        } else if (c === FORWARD_SLASH) {
          this.state = S_OPEN_TAG_SLASH;
        } else {
          this.fail("disallowed character in attribute name.");
        }
      }
      sAttribName() {
        const c = this.captureNameChars();
        if (c === EQUAL) {
          this.state = S_ATTRIB_VALUE;
        } else if (isS(c)) {
          this.state = S_ATTRIB_NAME_SAW_WHITE;
        } else if (c === GREATER) {
          this.fail("attribute without value.");
          this.pushAttrib(this.name, this.name);
          this.name = this.text = "";
          this.openTag();
        } else if (c !== EOC) {
          this.fail("disallowed character in attribute name.");
        }
      }
      sAttribNameSawWhite() {
        const c = this.skipSpaces();
        switch (c) {
          case EOC:
            return;
          case EQUAL:
            this.state = S_ATTRIB_VALUE;
            break;
          default:
            this.fail("attribute without value.");
            this.text = "";
            this.name = "";
            if (c === GREATER) {
              this.openTag();
            } else if (isNameStartChar(c)) {
              this.unget();
              this.state = S_ATTRIB_NAME;
            } else {
              this.fail("disallowed character in attribute name.");
              this.state = S_ATTRIB;
            }
        }
      }
      sAttribValue() {
        const c = this.getCodeNorm();
        if (isQuote(c)) {
          this.q = c;
          this.state = S_ATTRIB_VALUE_QUOTED;
        } else if (!isS(c)) {
          this.fail("unquoted attribute value.");
          this.state = S_ATTRIB_VALUE_UNQUOTED;
          this.unget();
        }
      }
      sAttribValueQuoted() {
        const { q, chunk } = this;
        let { i: start } = this;
        while (true) {
          switch (this.getCode()) {
            case q:
              this.pushAttrib(this.name, this.text + chunk.slice(start, this.prevI));
              this.name = this.text = "";
              this.q = null;
              this.state = S_ATTRIB_VALUE_CLOSED;
              return;
            case AMP:
              this.text += chunk.slice(start, this.prevI);
              this.state = S_ENTITY;
              this.entityReturnState = S_ATTRIB_VALUE_QUOTED;
              return;
            case NL:
            case NL_LIKE:
            case TAB:
              this.text += `${chunk.slice(start, this.prevI)} `;
              start = this.i;
              break;
            case LESS:
              this.text += chunk.slice(start, this.prevI);
              this.fail("disallowed character.");
              return;
            case EOC:
              this.text += chunk.slice(start);
              return;
            default:
          }
        }
      }
      sAttribValueClosed() {
        const c = this.getCodeNorm();
        if (isS(c)) {
          this.state = S_ATTRIB;
        } else if (c === GREATER) {
          this.openTag();
        } else if (c === FORWARD_SLASH) {
          this.state = S_OPEN_TAG_SLASH;
        } else if (isNameStartChar(c)) {
          this.fail("no whitespace between attributes.");
          this.unget();
          this.state = S_ATTRIB_NAME;
        } else {
          this.fail("disallowed character in attribute name.");
        }
      }
      sAttribValueUnquoted() {
        const c = this.captureTo(ATTRIB_VALUE_UNQUOTED_TERMINATOR);
        switch (c) {
          case AMP:
            this.state = S_ENTITY;
            this.entityReturnState = S_ATTRIB_VALUE_UNQUOTED;
            break;
          case LESS:
            this.fail("disallowed character.");
            break;
          case EOC:
            break;
          default:
            if (this.text.includes("]]>")) {
              this.fail('the string "]]>" is disallowed in char data.');
            }
            this.pushAttrib(this.name, this.text);
            this.name = this.text = "";
            if (c === GREATER) {
              this.openTag();
            } else {
              this.state = S_ATTRIB;
            }
        }
      }
      sCloseTag() {
        const c = this.captureNameChars();
        if (c === GREATER) {
          this.closeTag();
        } else if (isS(c)) {
          this.state = S_CLOSE_TAG_SAW_WHITE;
        } else if (c !== EOC) {
          this.fail("disallowed character in closing tag.");
        }
      }
      sCloseTagSawWhite() {
        switch (this.skipSpaces()) {
          case GREATER:
            this.closeTag();
            break;
          case EOC:
            break;
          default:
            this.fail("disallowed character in closing tag.");
        }
      }
      // END OF STATE ENGINE METHODS
      handleTextInRoot() {
        let { i: start, forbiddenState } = this;
        const { chunk, textHandler: handler } = this;
        scanLoop:
          while (true) {
            switch (this.getCode()) {
              case LESS: {
                this.state = S_OPEN_WAKA;
                if (handler !== void 0) {
                  const { text } = this;
                  const slice = chunk.slice(start, this.prevI);
                  if (text.length !== 0) {
                    handler(text + slice);
                    this.text = "";
                  } else if (slice.length !== 0) {
                    handler(slice);
                  }
                }
                forbiddenState = FORBIDDEN_START;
                break scanLoop;
              }
              case AMP:
                this.state = S_ENTITY;
                this.entityReturnState = S_TEXT;
                if (handler !== void 0) {
                  this.text += chunk.slice(start, this.prevI);
                }
                forbiddenState = FORBIDDEN_START;
                break scanLoop;
              case CLOSE_BRACKET:
                switch (forbiddenState) {
                  case FORBIDDEN_START:
                    forbiddenState = FORBIDDEN_BRACKET;
                    break;
                  case FORBIDDEN_BRACKET:
                    forbiddenState = FORBIDDEN_BRACKET_BRACKET;
                    break;
                  case FORBIDDEN_BRACKET_BRACKET:
                    break;
                  default:
                    throw new Error("impossible state");
                }
                break;
              case GREATER:
                if (forbiddenState === FORBIDDEN_BRACKET_BRACKET) {
                  this.fail('the string "]]>" is disallowed in char data.');
                }
                forbiddenState = FORBIDDEN_START;
                break;
              case NL_LIKE:
                if (handler !== void 0) {
                  this.text += `${chunk.slice(start, this.prevI)}
`;
                }
                start = this.i;
                forbiddenState = FORBIDDEN_START;
                break;
              case EOC:
                if (handler !== void 0) {
                  this.text += chunk.slice(start);
                }
                break scanLoop;
              default:
                forbiddenState = FORBIDDEN_START;
            }
          }
        this.forbiddenState = forbiddenState;
      }
      handleTextOutsideRoot() {
        let { i: start } = this;
        const { chunk, textHandler: handler } = this;
        let nonSpace = false;
        outRootLoop:
          while (true) {
            const code = this.getCode();
            switch (code) {
              case LESS: {
                this.state = S_OPEN_WAKA;
                if (handler !== void 0) {
                  const { text } = this;
                  const slice = chunk.slice(start, this.prevI);
                  if (text.length !== 0) {
                    handler(text + slice);
                    this.text = "";
                  } else if (slice.length !== 0) {
                    handler(slice);
                  }
                }
                break outRootLoop;
              }
              case AMP:
                this.state = S_ENTITY;
                this.entityReturnState = S_TEXT;
                if (handler !== void 0) {
                  this.text += chunk.slice(start, this.prevI);
                }
                nonSpace = true;
                break outRootLoop;
              case NL_LIKE:
                if (handler !== void 0) {
                  this.text += `${chunk.slice(start, this.prevI)}
`;
                }
                start = this.i;
                break;
              case EOC:
                if (handler !== void 0) {
                  this.text += chunk.slice(start);
                }
                break outRootLoop;
              default:
                if (!isS(code)) {
                  nonSpace = true;
                }
            }
          }
        if (!nonSpace) {
          return;
        }
        if (!this.sawRoot && !this.reportedTextBeforeRoot) {
          this.fail("text data outside of root node.");
          this.reportedTextBeforeRoot = true;
        }
        if (this.closedRoot && !this.reportedTextAfterRoot) {
          this.fail("text data outside of root node.");
          this.reportedTextAfterRoot = true;
        }
      }
      pushAttribNS(name2, value2) {
        var _a;
        const { prefix, local } = this.qname(name2);
        const attr = { name: name2, prefix, local, value: value2 };
        this.attribList.push(attr);
        (_a = this.attributeHandler) === null || _a === void 0 ? void 0 : _a.call(this, attr);
        if (prefix === "xmlns") {
          const trimmed = value2.trim();
          if (this.currentXMLVersion === "1.0" && trimmed === "") {
            this.fail("invalid attempt to undefine prefix in XML 1.0");
          }
          this.topNS[local] = trimmed;
          nsPairCheck(this, local, trimmed);
        } else if (name2 === "xmlns") {
          const trimmed = value2.trim();
          this.topNS[""] = trimmed;
          nsPairCheck(this, "", trimmed);
        }
      }
      pushAttribPlain(name2, value2) {
        var _a;
        const attr = { name: name2, value: value2 };
        this.attribList.push(attr);
        (_a = this.attributeHandler) === null || _a === void 0 ? void 0 : _a.call(this, attr);
      }
      /**
       * End parsing. This performs final well-formedness checks and resets the
       * parser to a clean state.
       *
       * @returns this
       */
      end() {
        var _a, _b;
        if (!this.sawRoot) {
          this.fail("document must contain a root element.");
        }
        const { tags } = this;
        while (tags.length > 0) {
          const tag = tags.pop();
          this.fail(`unclosed tag: ${tag.name}`);
        }
        if (this.state !== S_BEGIN && this.state !== S_TEXT) {
          this.fail("unexpected end.");
        }
        const { text } = this;
        if (text.length !== 0) {
          (_a = this.textHandler) === null || _a === void 0 ? void 0 : _a.call(this, text);
          this.text = "";
        }
        this._closed = true;
        (_b = this.endHandler) === null || _b === void 0 ? void 0 : _b.call(this);
        this._init();
        return this;
      }
      /**
       * Resolve a namespace prefix.
       *
       * @param prefix The prefix to resolve.
       *
       * @returns The namespace URI or ``undefined`` if the prefix is not defined.
       */
      resolve(prefix) {
        var _a, _b;
        let uri = this.topNS[prefix];
        if (uri !== void 0) {
          return uri;
        }
        const { tags } = this;
        for (let index = tags.length - 1; index >= 0; index--) {
          uri = tags[index].ns[prefix];
          if (uri !== void 0) {
            return uri;
          }
        }
        uri = this.ns[prefix];
        if (uri !== void 0) {
          return uri;
        }
        return (_b = (_a = this.opt).resolvePrefix) === null || _b === void 0 ? void 0 : _b.call(_a, prefix);
      }
      /**
       * Parse a qname into its prefix and local name parts.
       *
       * @param name The name to parse
       *
       * @returns
       */
      qname(name2) {
        const colon = name2.indexOf(":");
        if (colon === -1) {
          return { prefix: "", local: name2 };
        }
        const local = name2.slice(colon + 1);
        const prefix = name2.slice(0, colon);
        if (prefix === "" || local === "" || local.includes(":")) {
          this.fail(`malformed name: ${name2}.`);
        }
        return { prefix, local };
      }
      processAttribsNS() {
        var _a;
        const { attribList } = this;
        const tag = this.tag;
        {
          const { prefix, local } = this.qname(tag.name);
          tag.prefix = prefix;
          tag.local = local;
          const uri = tag.uri = (_a = this.resolve(prefix)) !== null && _a !== void 0 ? _a : "";
          if (prefix !== "") {
            if (prefix === "xmlns") {
              this.fail('tags may not have "xmlns" as prefix.');
            }
            if (uri === "") {
              this.fail(`unbound namespace prefix: ${JSON.stringify(prefix)}.`);
              tag.uri = prefix;
            }
          }
        }
        if (attribList.length === 0) {
          return;
        }
        const { attributes } = tag;
        const seen = /* @__PURE__ */ new Set();
        for (const attr of attribList) {
          const { name: name2, prefix, local } = attr;
          let uri;
          let eqname;
          if (prefix === "") {
            uri = name2 === "xmlns" ? XMLNS_NAMESPACE : "";
            eqname = name2;
          } else {
            uri = this.resolve(prefix);
            if (uri === void 0) {
              this.fail(`unbound namespace prefix: ${JSON.stringify(prefix)}.`);
              uri = prefix;
            }
            eqname = `{${uri}}${local}`;
          }
          if (seen.has(eqname)) {
            this.fail(`duplicate attribute: ${eqname}.`);
          }
          seen.add(eqname);
          attr.uri = uri;
          attributes[name2] = attr;
        }
        this.attribList = [];
      }
      processAttribsPlain() {
        const { attribList } = this;
        const attributes = this.tag.attributes;
        for (const { name: name2, value: value2 } of attribList) {
          if (attributes[name2] !== void 0) {
            this.fail(`duplicate attribute: ${name2}.`);
          }
          attributes[name2] = value2;
        }
        this.attribList = [];
      }
      /**
       * Handle a complete open tag. This parser code calls this once it has seen
       * the whole tag. This method checks for well-formeness and then emits
       * ``onopentag``.
       */
      openTag() {
        var _a;
        this.processAttribs();
        const { tags } = this;
        const tag = this.tag;
        tag.isSelfClosing = false;
        (_a = this.openTagHandler) === null || _a === void 0 ? void 0 : _a.call(this, tag);
        tags.push(tag);
        this.state = S_TEXT;
        this.name = "";
      }
      /**
       * Handle a complete self-closing tag. This parser code calls this once it has
       * seen the whole tag. This method checks for well-formeness and then emits
       * ``onopentag`` and ``onclosetag``.
       */
      openSelfClosingTag() {
        var _a, _b, _c;
        this.processAttribs();
        const { tags } = this;
        const tag = this.tag;
        tag.isSelfClosing = true;
        (_a = this.openTagHandler) === null || _a === void 0 ? void 0 : _a.call(this, tag);
        (_b = this.closeTagHandler) === null || _b === void 0 ? void 0 : _b.call(this, tag);
        const top = this.tag = (_c = tags[tags.length - 1]) !== null && _c !== void 0 ? _c : null;
        if (top === null) {
          this.closedRoot = true;
        }
        this.state = S_TEXT;
        this.name = "";
      }
      /**
       * Handle a complete close tag. This parser code calls this once it has seen
       * the whole tag. This method checks for well-formeness and then emits
       * ``onclosetag``.
       */
      closeTag() {
        const { tags, name: name2 } = this;
        this.state = S_TEXT;
        this.name = "";
        if (name2 === "") {
          this.fail("weird empty close tag.");
          this.text += "</>";
          return;
        }
        const handler = this.closeTagHandler;
        let l = tags.length;
        while (l-- > 0) {
          const tag = this.tag = tags.pop();
          this.topNS = tag.ns;
          handler === null || handler === void 0 ? void 0 : handler(tag);
          if (tag.name === name2) {
            break;
          }
          this.fail("unexpected close tag.");
        }
        if (l === 0) {
          this.closedRoot = true;
        } else if (l < 0) {
          this.fail(`unmatched closing tag: ${name2}.`);
          this.text += `</${name2}>`;
        }
      }
      /**
       * Resolves an entity. Makes any necessary well-formedness checks.
       *
       * @param entity The entity to resolve.
       *
       * @returns The parsed entity.
       */
      parseEntity(entity) {
        if (entity[0] !== "#") {
          const defined = this.ENTITIES[entity];
          if (defined !== void 0) {
            return defined;
          }
          this.fail(this.isName(entity) ? "undefined entity." : "disallowed character in entity name.");
          return `&${entity};`;
        }
        let num = NaN;
        if (entity[1] === "x" && /^#x[0-9a-f]+$/i.test(entity)) {
          num = parseInt(entity.slice(2), 16);
        } else if (/^#[0-9]+$/.test(entity)) {
          num = parseInt(entity.slice(1), 10);
        }
        if (!this.isChar(num)) {
          this.fail("malformed character entity.");
          return `&${entity};`;
        }
        return String.fromCodePoint(num);
      }
    };
    exports.SaxesParser = SaxesParser2;
  }
});

// src/dav.ts
var import_saxes = __toESM(require_saxes(), 1);
var DAV = "DAV:";
var CAL = "urn:ietf:params:xml:ns:caldav";
var APPLE = "http://apple.com/ns/ical/";
var CARD = "urn:ietf:params:xml:ns:carddav";
var ns = ' xmlns:d="DAV:" xmlns:c="' + CAL + '" xmlns:a="' + CARD + '"';
var propfind = (fields2) => "<d:propfind" + ns + "><d:prop>" + fields2 + "</d:prop></d:propfind>";
function address(base, path) {
  if (!path || /^[a-z][a-z0-9+.-]*:/i.test(path) && !path.startsWith("https://") || /[\s\\#\x00-\x1f]/.test(path) || path.startsWith("//"))
    throw Error("无效的 DAV 地址");
  if (/^https:\/\//i.test(path)) path = path.replace(/^(https:\/\/[^/]+):443\//i, "$1/");
  const absolute = path.startsWith("/") ? base.split("/").slice(0, 3).join("/") + path : path.startsWith("https://") ? path : base.slice(0, base.lastIndexOf("/") + 1) + path;
  if (!/^https:\/\/(?:p\d+-)?(?:caldav|contacts|carddav)\.icloud\.com(?:\.cn)?\//i.test(absolute) || /(?:^|\/)(?:\.|%2e){1,2}(?:\/|$)|%2f|%5c/i.test(absolute))
    throw Error("已拒绝非 iCloud 服务地址");
  return absolute;
}
function child(book, url) {
  const value2 = address(book.url, url);
  if (!book.url.endsWith("/") || !value2.startsWith(book.url) || !/^[^/?]+$/.test(value2.slice(book.url.length)))
    throw Error("资源不属于所选账户");
  return value2;
}
var Element = class {
  constructor(name2, uri) {
    this.name = name2;
    this.uri = uri;
    this.text = "";
    this.nodes = [];
    this.attrs = [];
  }
  find(name2, uri = DAV) {
    return this.nodes.find((n) => n.name === name2 && n.uri === uri);
  }
  all(name2, uri = DAV) {
    return this.nodes.filter((n) => n.name === name2 && n.uri === uri);
  }
  value(name2) {
    return this.find(name2)?.text.trim() || "";
  }
};
function multi(xml) {
  const parser = new import_saxes.SaxesParser({ xmlns: true });
  const root = new Element("root", "");
  const stack = [root];
  parser.on("doctype", () => {
    throw Error("DTD");
  });
  parser.on("opentag", (tag) => {
    if (stack.length > 60) throw Error("depth");
    const el = new Element(tag.local, tag.uri);
    el.attrs = Object.values(tag.attributes).map((a) => a.value);
    stack[stack.length - 1].nodes.push(el);
    stack.push(el);
  });
  const append = (s) => {
    stack[stack.length - 1].text += s;
  };
  parser.on("text", append);
  parser.on("cdata", append);
  parser.on("closetag", () => {
    stack.pop();
  });
  try {
    parser.write(xml).close();
  } catch {
    throw Error("iCloud 响应不是完整的 DAV XML");
  }
  const ms = root.find("multistatus");
  if (!ms || ms.find("error")) throw Error("iCloud 未返回完整列表");
  return ms.all("response").map((row) => {
    const out = new Element("row", DAV);
    const url = row.find("href");
    if (!url?.text.trim() || row.find("status")) throw Error("iCloud 返回部分失败，已停止同步");
    out.nodes.push(url);
    for (const stat of row.all("propstat")) {
      if (/\s200\b/.test(stat.value("status"))) out.nodes.push(...stat.find("prop")?.nodes || []);
    }
    return out;
  });
}
function requireStatus(reply, codes) {
  if (codes.includes(reply.status)) return;
  if (reply.status === 401) throw Error("请检查 Apple 账户、服务地区和 App 专用密码");
  if (reply.status === 412) throw Error("云端已有更新，未覆盖。请刷新后重试");
  throw Error("iCloud 请求失败（HTTP " + reply.status + "）");
}
var Dav = class {
  constructor(wire) {
    this.wire = wire;
  }
  async request(url, method, depth = "", body = "", match = "", mime = "application/xml; charset=utf-8") {
    let at = address("", url);
    for (let i = 0; i < 5; i++) {
      const reply = await this.wire.send(at, method, depth, body, match, mime);
      if (![301, 302, 307, 308].includes(reply.status)) return { at, reply };
      if (method !== "PROPFIND") throw Error("资源已迁移，请重新发现账户");
      at = address(at, reply.location);
    }
    throw Error("iCloud 重定向次数过多");
  }
  async props(url, fields2, depth = "0") {
    const { at, reply } = await this.request(url, "PROPFIND", depth, propfind(fields2));
    requireStatus(reply, [207]);
    return { at, rows: multi(reply.text) };
  }
  async discover(contacts, china) {
    const start = contacts ? china ? "https://contacts.icloud.com.cn/" : "https://contacts.icloud.com/" : "https://caldav.icloud.com/";
    const uri = contacts ? CARD : CAL;
    const home = contacts ? "addressbook-home-set" : "calendar-home-set";
    const prop = contacts ? "<a:addressbook-home-set/>" : "<c:calendar-home-set/>";
    let res = await this.props(start, "<d:current-user-principal/>" + prop);
    if (!res.rows[0]?.find(home, uri)) {
      const href2 = res.rows[0]?.find("current-user-principal")?.value("href");
      if (!href2) throw Error("未找到 Apple 账户入口");
      res = await this.props(address(res.at, href2), prop);
    }
    const href = res.rows[0]?.find(home, uri)?.value("href");
    if (!href) throw Error("账户没有对应的 DAV 服务");
    const list = await this.props(
      address(res.at, href),
      "<d:resourcetype/><d:displayname/><d:current-user-privilege-set/><c:supported-calendar-component-set/>" + (contacts ? "" : '<ic:calendar-color xmlns:ic="' + APPLE + '"/>'),
      "1"
    );
    const books = [];
    for (const entry of list.rows) {
      if (!entry.find("resourcetype")?.find(contacts ? "addressbook" : "calendar", uri)) continue;
      const comps = entry.find("supported-calendar-component-set", CAL);
      if (!contacts && comps && !comps.all("comp", CAL).some((c) => c.attrs.includes("VEVENT"))) continue;
      const rights = entry.find("current-user-privilege-set");
      const readOnly = !!rights && !rights.all("privilege").some((p) => p.find("all") || p.find("write") || p.find("write-content"));
      const url = address(list.at, entry.value("href")).replace(/\/?$/, "/");
      if (!books.some((b) => b.url === url)) {
        const book = {
          url,
          title: entry.value("displayname") || (contacts ? "通讯录" : "日历"),
          contacts,
          readOnly
        };
        const color = entry.find("calendar-color", APPLE)?.text.trim();
        if (!contacts && color && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(color)) book.color = color.slice(0, 7);
        books.push(book);
      }
    }
    if (!books.length) throw Error("未发现可用的日历或通讯录");
    return books;
  }
  async index(book) {
    const { at, rows } = await this.props(book.url, "<d:resourcetype/><d:getetag/>", "1");
    if (at !== book.url) throw Error("地址已变更，请重新发现账户");
    const entries = /* @__PURE__ */ new Map();
    let found = false;
    for (const row of rows) {
      const url = address(at, row.value("href"));
      if (url.replace(/\/?$/, "/") === at) {
        found = true;
        continue;
      }
      if (row.find("resourcetype")?.find("collection")) continue;
      const tag = row.value("getetag");
      if (!tag || tag === "*" || entries.has(url)) throw Error("云端列表缺失版本或有重复，已停止");
      entries.set(child(book, url), tag);
    }
    if (!found) throw Error("云端未确认所选集合，已停止");
    return entries;
  }
  async fetch(book, urls) {
    const result = [];
    const prefix = book.contacts ? "a:addressbook" : "c:calendar";
    const data = book.contacts ? "address-data" : "calendar-data";
    const field = book.contacts ? "<a:address-data/>" : "<c:calendar-data/>";
    for (let i = 0; i < urls.length; i += 30) {
      const batch = urls.slice(i, i + 30);
      const hrefs = batch.map(
        (u) => "<d:href>" + child(book, u).replace(/^https:\/\/[^/]+/, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") + "</d:href>"
      ).join("");
      const xml = "<" + prefix + "-multiget" + ns + "><d:prop><d:getetag/>" + field + "</d:prop>" + hrefs + "</" + prefix + "-multiget>";
      const { reply } = await this.request(book.url, "REPORT", "1", xml);
      requireStatus(reply, [207]);
      const need = new Set(batch);
      for (const row of multi(reply.text)) {
        const url = child(book, row.value("href"));
        const body = row.find(data, book.contacts ? CARD : CAL)?.text;
        const etag = row.value("getetag");
        if (!need.delete(url) || !body || !etag || etag === "*") throw Error("资源响应不完整");
        result.push({ url, etag, body });
      }
      if (need.size) throw Error("服务器未返回所有请求的资源");
    }
    return result;
  }
  async gone(book, url) {
    const { reply } = await this.request(child(book, url), "GET");
    return reply.status === 404 || reply.status === 410;
  }
  async write(book, url, etag, body) {
    if (book.readOnly || !/^(?:\*|"[^"\r\n]+")$/.test(etag) || !body && etag === "*")
      throw Error("只读资源或没有可靠的版本，无法提交");
    const mime = book.contacts ? "text/vcard; charset=utf-8" : "text/calendar; charset=utf-8";
    const { reply } = await this.request(child(book, url), body ? "PUT" : "DELETE", "", body, etag, mime);
    requireStatus(reply, [200, 201, 204]);
    return reply.etag;
  }
};

// src/formats.ts
var unescape = (s) => s.replace(/\\([nN,;\\])/g, (_, v) => /[nN]/.test(v) ? "\n" : v);
var escape = (s) => s.replace(/([\\,;])/g, "\\$1").replace(/\r\n?|\n/g, "\\n");
var name = (s) => s.split(/[;:]/, 1)[0].split(".").pop().toUpperCase();
var value = (s) => s.slice(s.indexOf(":") + 1);
var find = (lines2, key) => lines2.find((l) => name(l) === key) || "";
var read = (lines2, key) => unescape(value(find(lines2, key)));
function lines(body) {
  return body.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").trim().split("\n");
}
function serialize(rows) {
  return rows.map((line) => {
    let out = "", bytes = 0;
    for (const ch of line) {
      const code = ch.codePointAt(0);
      const size = code < 128 ? 1 : code < 2048 ? 2 : code < 65536 ? 3 : 4;
      if (bytes + size > 75) {
        out += "\r\n ";
        bytes = 1;
      }
      out += ch;
      bytes += size;
    }
    return out;
  }).join("\r\n") + "\r\n";
}
function put(rows, key, val, header2 = key) {
  const at = rows.findIndex((l) => name(l) === key);
  if (at < 0) rows.push(header2 + ":" + val);
  else rows[at] = header2 + ":" + val;
}
function separator(line) {
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') quoted = !quoted;
    if (line[i] === ":" && !quoted) return i;
  }
  throw Error("名片属性缺少分隔符");
}
function header(line) {
  return line.slice(0, separator(line));
}
function cardValue(line) {
  return line.slice(separator(line) + 1);
}
function group(line) {
  return /^([^. ;:]+)\./.exec(line)?.[1].toLowerCase();
}
function parts(raw) {
  const fields2 = [""];
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === ";") fields2.push("");
    else if (raw[i] === "\\" && i + 1 < raw.length) fields2[fields2.length - 1] += raw[i] + raw[++i];
    else fields2[fields2.length - 1] += raw[i];
  }
  return fields2;
}
function contactValue(line) {
  const raw = cardValue(line);
  if (name(line) === "TEL" && /^tel:/i.test(raw)) return raw.slice(4);
  return unescape(raw);
}
function inlinePhoto(line) {
  if (!line) return "";
  const body = cardValue(line).replace(/\s/g, "");
  const raw = body.replace(/^data:image\/(?:jpeg|jpg|png|gif|webp);base64,/i, "");
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(raw) || raw.length > 8 * 1024 * 1024) return "";
  const type = raw.startsWith("/9j/") ? "jpeg" : raw.startsWith("iVBOR") ? "png" : raw.startsWith("R0lGOD") ? "gif" : raw.startsWith("UklGR") ? "webp" : "";
  return type ? "data:image/" + type + ";base64," + raw : "";
}
function parsePerson(item) {
  const rows = lines(item.body);
  if (rows[0].toUpperCase() !== "BEGIN:VCARD" || rows[rows.length - 1].toUpperCase() !== "END:VCARD" || rows.filter((l) => /^(BEGIN|END):/i.test(l)).length !== 2 || /group/i.test(read(rows, "KIND") + read(rows, "X-ADDRESSBOOKSERVER-KIND")) || !["3.0", "4.0"].includes(read(rows, "VERSION")) || /ENCODING=QUOTED-PRINTABLE/i.test(item.body))
    throw Error("暂不支持此名片");
  const labels = /* @__PURE__ */ new Map();
  for (const row of rows) {
    const prefix = group(row);
    if (prefix && name(row) === "X-ABLABEL") labels.set(prefix, contactValue(row));
  }
  const label = (line) => {
    const tag = labels.get(group(line) || "") || /;TYPE="?([^";,]+)/i.exec(header(line))?.[1] || "";
    const plain = tag.replace(/^_\$!<(.+)>!\$_$/, "$1");
    const known = /* @__PURE__ */ new Map([
      ["cell", "手机"],
      ["mobile", "手机"],
      ["work", "工作"],
      ["home", "住宅"],
      ["internet", "邮箱"],
      ["sms", "短信"],
      ["iphone", "iPhone"],
      ["pager", "寻呼机"],
      ["fax", "传真"],
      ["voice", "电话"]
    ]);
    return known.get(plain.toLowerCase()) || plain;
  };
  const tel = rows.filter((l) => name(l) === "TEL");
  const mail = rows.filter((l) => name(l) === "EMAIL");
  const field = (key) => {
    const l = find(rows, key);
    return l ? cardValue(l) : "";
  };
  const structured = parts(field("N"));
  return {
    url: item.url,
    etag: item.etag,
    name: unescape(field("FN")),
    family: unescape(structured[0]),
    given: unescape(structured[1] || ""),
    company: unescape(parts(field("ORG"))[0]),
    job: unescape(field("TITLE")),
    nickname: unescape(field("NICKNAME")),
    note: unescape(field("NOTE")),
    birthday: field("BDAY").replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3").replace(/^--(\d\d)(\d\d)$/, "--$1-$2"),
    photo: inlinePhoto(find(rows, "PHOTO")),
    addresses: rows.filter((l) => name(l) === "ADR").map((l) => parts(cardValue(l)).map(unescape)),
    addressLabels: rows.filter((l) => name(l) === "ADR").map(label),
    websites: rows.filter((l) => name(l) === "URL").map(contactValue),
    phones: tel.map(contactValue),
    emails: mail.map(contactValue),
    phoneLabels: tel.map(label),
    emailLabels: mail.map(label)
  };
}
function confirmsCreation(actual, expected) {
  const stable = (body) => lines(body).filter((line) => name(line) !== "REV").join("\n");
  return stable(actual) === stable(expected);
}
function matchesPerson(person, query) {
  const key = query.trim().toLowerCase();
  if (!key) return true;
  const fields2 = [
    person.name,
    person.family + person.given,
    person.given + " " + person.family,
    person.company,
    person.nickname,
    person.job,
    ...person.addresses.flat(),
    ...person.emails,
    ...person.phones
  ];
  if (fields2.some((x) => x.toLowerCase().includes(key))) return true;
  const digits = key.replace(/\D/g, "");
  return !!digits && /^[+\d\s().-]+$/.test(key) && person.phones.some((p) => p.replace(/\D/g, "").includes(digits));
}
function personData(old, person, uuid) {
  const fields2 = [
    person.name,
    person.family,
    person.given,
    person.company,
    ...person.phones,
    ...person.emails,
    person.job,
    person.birthday,
    person.nickname,
    ...person.websites,
    ...person.addresses.flat(),
    ...person.phoneLabels,
    ...person.emailLabels,
    ...person.addressLabels
  ];
  if (/[\0]/.test(person.note) || !person.name.trim() || fields2.some((s) => /[\r\n\0]/.test(s)) || !/^[a-zA-Z0-9-]+$/.test(uuid))
    throw Error("请填写有效的姓名和联系方式");
  const prev = old ? parsePerson(old) : void 0;
  if (prev && (person.etag !== prev.etag || person.url !== prev.url))
    throw Error("云端名片已更新，请重新打开联系人");
  const rows = old ? lines(old.body).slice(0, -1) : ["BEGIN:VCARD", "VERSION:3.0", "UID:" + uuid];
  const replace = (key, s) => {
    const l = find(rows, key);
    put(rows, key, s, l ? header(l) : key);
  };
  if (prev?.name !== person.name) replace("FN", escape(person.name));
  const current = find(rows, "N");
  const automatic = prev && current && cardValue(current) === ";" + escape(prev.name) + ";;;" && !person.family && person.given === prev.given;
  if (!current || person.family !== prev?.family || person.given !== prev?.given || automatic) {
    const values = current ? parts(cardValue(current)) : ["", "", "", "", ""];
    while (values.length < 5) values.push("");
    if (!current || person.family !== prev?.family) values[0] = escape(person.family);
    if (!current || person.given !== prev?.given || automatic)
      values[1] = escape(
        automatic || !person.family && !person.given && !current ? person.name : person.given
      );
    replace("N", values.join(";"));
  }
  if (person.company !== (prev?.company || "")) {
    const org = find(rows, "ORG");
    const values = org ? parts(cardValue(org)) : [];
    values[0] = escape(person.company);
    replace("ORG", values.join(";"));
  }
  const removed = /* @__PURE__ */ new Set();
  const drop = (line) => {
    const prefix = group(line);
    if (prefix) removed.add(prefix);
    rows.splice(rows.indexOf(line), 1);
  };
  for (const [key, next, before] of [
    ["NOTE", person.note, prev?.note],
    ["TITLE", person.job, prev?.job],
    ["BDAY", person.birthday, prev?.birthday],
    ["NICKNAME", person.nickname, prev?.nickname]
  ]) {
    if (next === (before || "")) continue;
    const l = find(rows, key);
    if (!next) {
      if (l) drop(l);
      continue;
    }
    if (key === "BDAY") {
      if (!/^(?:\d{4}-|--)\d\d-\d\d$/.test(next)) throw Error("不支持的生日格式");
      replace(
        key,
        read(rows, "VERSION") === "4.0" ? next.replace(/^(\d{4}|-)-(\d\d)-(\d\d)$/, "$1$2$3").replace(/^-(\d{4})$/, "--$1") : next
      );
    } else replace(key, escape(next));
  }
  const modifyRows = (key, values, previous) => {
    const original = rows.filter((l) => name(l) === key);
    original.forEach((line, i) => {
      if (i >= values.length || key === "ADR" && !values[i]) drop(line);
      else if (values[i] !== previous[i]) rows[rows.indexOf(line)] = header(line) + ":" + values[i];
    });
    for (let i = original.length; i < values.length; i++) {
      rows.push(key + ":" + values[i]);
    }
  };
  const addr = (a) => a.map(escape).join(";");
  modifyRows("ADR", person.addresses.map(addr), prev?.addresses.map(addr) || []);
  modifyRows("URL", person.websites, prev?.websites || []);
  const update = (key, values, def) => {
    let index = 0;
    for (let i = 0; i < rows.length; i++) {
      const line = rows[i];
      if (name(line) !== key) continue;
      const next = values[index++];
      if (next === void 0) throw Error("名片字段不完整，请刷新后重试");
      if (next === contactValue(line)) continue;
      if (!next) {
        const prefix = group(line);
        if (prefix) removed.add(prefix);
        rows.splice(i--, 1);
        continue;
      }
      const uri = key === "TEL" && (/^tel:/i.test(cardValue(line)) || /;VALUE=uri/i.test(header(line)));
      rows[i] = header(line) + ":" + (uri ? "tel:" + next.replace(/^tel:/i, "") : escape(next));
    }
    for (const s of values.slice(index)) if (s) rows.push(def + ":" + escape(s));
  };
  update("TEL", person.phones, "TEL;TYPE=CELL");
  update("EMAIL", person.emails, "EMAIL;TYPE=INTERNET");
  for (const prefix of removed) {
    if (rows.some((l) => group(l) === prefix && name(l) !== "X-ABLABEL")) continue;
    for (let i = rows.length - 1; i >= 0; i--)
      if (group(rows[i]) === prefix && name(rows[i]) === "X-ABLABEL") rows.splice(i, 1);
  }
  let suffix = 0;
  function applyLabels(key, labels, before, values) {
    const entries = rows.filter((l) => name(l) === key);
    let k = 0;
    for (let i = 0; i < values.length; i++) {
      if (!values[i]) continue;
      const line = entries[k++];
      if (!line || !labels[i] || labels[i] === before[i]) continue;
      let prefix = group(line);
      if (!prefix) {
        do {
          prefix = "item" + ++suffix;
        } while (rows.some((row) => group(row) === prefix));
        rows[rows.indexOf(line)] = prefix + "." + line;
      }
      const idx = rows.findIndex((l) => group(l) === prefix && name(l) === "X-ABLABEL");
      const text = prefix + ".X-ABLabel:" + escape(labels[i]);
      if (idx === -1) rows.push(text);
      else rows[idx] = text;
    }
  }
  applyLabels("TEL", person.phoneLabels, prev?.phoneLabels || [], person.phones);
  applyLabels("EMAIL", person.emailLabels, prev?.emailLabels || [], person.emails);
  applyLabels("ADR", person.addressLabels, prev?.addressLabels || [], person.addresses.map(addr));
  put(rows, "REV", stamp(Date.now()));
  return serialize([...rows, "END:VCARD"]);
}
function stamp(ms, day = false) {
  const iso = new Date(ms).toISOString().replace(/[-:]/g, "");
  return day ? iso.slice(0, 8) : iso.slice(0, 15) + "Z";
}
function time(line) {
  const raw = value(line);
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)(Z)?)?$/.exec(raw);
  if (!m) throw Error("日期格式不支持");
  const [y, mo, d, h, mi, s] = m.slice(1, 7).map((x) => Number(x || 0));
  const utc = Date.UTC(y, mo - 1, d, h, mi, s);
  if (stamp(utc, !m[4]).replace(/Z$/, "") !== raw.replace(/Z$/, "")) throw Error("无效日期");
  if (!m[4] || m[7]) return utc;
  const zone = /;TZID="?([^";:]+)/i.exec(line)?.[1];
  if (!zone) return new Date(y, mo - 1, d, h, mi, s).getTime();
  if (zone === "Asia/Shanghai" && y >= 1992) return utc - 8 * 36e5;
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  });
  let instant = utc;
  for (let i = 0; i < 4; i++) {
    const p = fmt.formatToParts(instant);
    const n = (kind) => Number(p.find((t) => t.type === kind)?.value);
    const diff = utc - Date.UTC(n("year"), n("month") - 1, n("day"), n("hour") % 24, n("minute"), n("second"));
    if (!diff) return instant;
    instant += diff;
  }
  throw Error("无法转换时区");
}
function eventParts(body) {
  const all = lines(body);
  const at = all.findIndex((s) => /^BEGIN:VEVENT$/i.test(s));
  const end = all.findIndex((s) => /^END:VEVENT$/i.test(s));
  if (at < 1 || end <= at || all.filter((l) => /^BEGIN:VEVENT$/i.test(l)).length !== 1 || !/^BEGIN:VCALENDAR$/i.test(all[0]) || !/^END:VCALENDAR$/i.test(all[all.length - 1]))
    throw Error("无法安全处理日程系列");
  const rows = [], alarms = [];
  let alarm = false;
  for (const line of all.slice(at + 1, end)) {
    if (/^BEGIN:VALARM$/i.test(line)) alarm = true;
    (alarm ? alarms : rows).push(line);
    if (/^END:VALARM$/i.test(line)) alarm = false;
  }
  return { head: all.slice(0, at + 1), rows, alarms, tail: all.slice(end) };
}
function parseEvent(body) {
  const { rows, alarms } = eventParts(body);
  const uid = read(rows, "UID");
  const dt = find(rows, "DTSTART");
  const allDay = value(dt).length === 8;
  const start = time(dt);
  const end = find(rows, "DTEND") ? time(find(rows, "DTEND")) : allDay ? start + 864e5 : start;
  const repeat = read(rows, "RRULE");
  if (!uid || end <= start || rows.some((l) => ["EXDATE", "RDATE", "RECURRENCE-ID", "DURATION"].includes(name(l))) || repeat && !/^FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)(;INTERVAL=[1-9]\d*)?(;COUNT=[1-9]\d*)?$/.test(repeat))
    throw Error("暂不支持该日程规则");
  const reminder = [];
  for (const l of alarms.filter((l2) => name(l2) === "TRIGGER")) {
    const m = /^-?P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(value(l));
    if (m && (value(l).startsWith("-") || value(l) === "PT0M"))
      reminder.push(1440 * +(m[1] || 0) + 60 * +(m[2] || 0) + +(m[3] || 0));
  }
  return {
    id: 0,
    uid,
    title: read(rows, "SUMMARY"),
    start,
    end,
    allDay,
    place: read(rows, "LOCATION"),
    notes: read(rows, "DESCRIPTION"),
    repeat,
    reminder,
    protectedFields: !!(find(rows, "ATTENDEE") || find(rows, "ORGANIZER") || repeat)
  };
}
function eventData(old, event) {
  if (!event.uid || /[\r\n]/.test(event.uid) || event.end <= event.start || event.protectedFields || event.repeat || event.allDay && (event.start % 864e5 || event.end % 864e5))
    throw Error("无法无损回写该日程");
  const prev = old ? parseEvent(old) : void 0;
  if (prev && (prev.uid !== event.uid || prev.protectedFields)) throw Error("受保护的日程");
  const parts2 = old ? eventParts(old) : {
    head: ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//HarborDAV//HarmonyOS//ZH", "BEGIN:VEVENT"],
    rows: ["UID:" + escape(event.uid)],
    alarms: [],
    tail: ["END:VEVENT", "END:VCALENDAR"]
  };
  const { rows } = parts2;
  put(rows, "DTSTAMP", stamp(Date.now()));
  put(rows, "LAST-MODIFIED", stamp(Date.now()));
  if (prev?.title !== event.title) put(rows, "SUMMARY", escape(event.title));
  if (prev?.place !== event.place) put(rows, "LOCATION", escape(event.place));
  if (prev?.notes !== event.notes) put(rows, "DESCRIPTION", escape(event.notes));
  if (!prev || prev.start !== event.start || prev.end !== event.end || prev.allDay !== event.allDay) {
    for (const k of ["DTSTART", "DTEND"])
      put(
        rows,
        k,
        stamp(k === "DTSTART" ? event.start : event.end, event.allDay),
        k + (event.allDay ? ";VALUE=DATE" : "")
      );
  }
  if (JSON.stringify(prev?.reminder || []) !== JSON.stringify(event.reminder)) {
    if (parts2.alarms.some((l) => /^ACTION:(?!DISPLAY)/i.test(l)) || parts2.alarms.filter((l) => name(l) === "TRIGGER").length !== (prev?.reminder.length || 0))
      throw Error("复杂提醒暂不回写");
    parts2.alarms = event.reminder.flatMap((n) => [
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:Reminder",
      "TRIGGER:-PT" + n + "M",
      "END:VALARM"
    ]);
  }
  return serialize([...parts2.head, ...rows, ...parts2.alarms, ...parts2.tail]);
}

// src/cache.ts
var Cache = class {
  constructor(db) {
    this.db = db;
  }
  read(scope, id) {
    const chunks = this.db.values("SELECT payload FROM blocks WHERE scope=? AND id=? ORDER BY seq", [
      scope,
      id
    ]);
    return chunks.length ? chunks.join("") : void 0;
  }
  write(scope, id, raw) {
    this.db.execute("DELETE FROM blocks WHERE scope=? AND id=?", [scope, id]);
    let start = 0, seq = 0;
    while (start < raw.length) {
      let end = Math.min(start + 65536, raw.length);
      if (end < raw.length && /[\uD800-\uDBFF]/.test(raw[end - 1])) end--;
      this.db.execute("INSERT INTO blocks(scope,id,seq,payload) VALUES(?,?,?,?)", [
        scope,
        id,
        String(seq++),
        raw.slice(start, end)
      ]);
      start = end;
    }
  }
  get(id) {
    return this.read("state", id);
  }
  memberRecords() {
    const ids = this.db.values("SELECT id FROM blocks WHERE scope='state' AND id LIKE 'member:%' AND seq=0", []);
    return new Map(ids.map((id) => [id, this.get(id)]));
  }
  set(id, raw) {
    this.db.atomic(() => this.write("state", id, raw));
  }
  drop(id) {
    this.db.execute("DELETE FROM blocks WHERE scope='state' AND id=?", [id]);
  }
  scope(user, book) {
    if (!user.trim() || !book.contacts) throw Error("缺少通讯录身份");
    return JSON.stringify([user.trim().toLowerCase(), book.url]);
  }
  load(user, book) {
    const scope = this.scope(user, book);
    const ids = this.db.values("SELECT id FROM blocks WHERE scope=? AND seq=0", [scope]);
    return ids.map((id) => {
      const item = JSON.parse(this.read(scope, id));
      if (item.url !== id || !id.startsWith(book.url) || !item.etag || !item.body)
        throw Error("通讯录缓存校验失败");
      return item;
    });
  }
  replace(user, book, old, items) {
    const scope = this.scope(user, book);
    const versions = new Map(old.map((i) => [i.url, i.etag]));
    this.db.atomic(() => {
      for (const i of items) {
        if (!i.url.startsWith(book.url) || !i.etag || !i.body) throw Error("拒绝跨账户缓存");
        if (i.etag !== versions.get(i.url)) this.write(scope, i.url, JSON.stringify(i));
        versions.delete(i.url);
      }
      for (const url of versions.keys())
        this.db.execute("DELETE FROM blocks WHERE scope=? AND id=?", [scope, url]);
      this.write("state", "contacts", JSON.stringify({ user, book, time: Date.now() }));
    });
  }
  clearContacts() {
    this.db.atomic(
      () => this.db.execute(
        "DELETE FROM blocks WHERE scope<>'state' OR id LIKE 'member:%' OR id LIKE 'pending:%' OR id LIKE 'auto-fill:%' OR id IN ('contacts','background','group')",
        []
      )
    );
  }
};

// src/group.ts
var GROUP_TITLE = "HarborDAV · iCloud";
var comparable = (p) => ({ ...p, photo: "", url: "", etag: "" });
var equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function patch(remote, base, edited) {
  const out = { ...remote };
  for (const field of ["name", "family", "given", "company", "nickname", "note", "birthday", "job"])
    if (base[field] !== edited[field]) out[field] = edited[field];
  for (const field of ["phones", "emails", "addresses"]) {
    const labels = field === "phones" ? "phoneLabels" : field === "emails" ? "emailLabels" : "addressLabels";
    if (equal(base[field], edited[field]) && equal(base[labels], edited[labels])) continue;
    if (base[field].length !== remote[field].length) throw Error("系统名片未完整保留该字段，请手动核对");
    const slots = base[field].map(() => -1);
    const free = new Set(edited[field].map((_, i) => i));
    for (const match of ["both", "value", "label", "any"]) {
      for (let i = 0; i < slots.length; i++) {
        if (slots[i] !== -1) continue;
        for (const j of free) {
          if ((match === "both" || match === "value") && !equal(base[field][i], edited[field][j])) continue;
          if ((match === "both" || match === "label") && base[labels][i] !== edited[labels][j]) continue;
          slots[i] = j;
          free.delete(j);
          break;
        }
      }
    }
    slots.push(...free);
    out[labels] = slots.map(
      (j, i) => j < 0 ? "" : i < base[field].length && edited[labels][j] === base[labels][i] ? remote[labels][i] : edited[labels][j]
    );
    if (field === "addresses") out.addresses = slots.map((j) => j < 0 ? [] : edited.addresses[j]);
    else out[field] = slots.map((j) => j < 0 ? "" : edited[field][j]);
  }
  if (!equal(base.websites, edited.websites)) out.websites = edited.websites;
  return out;
}
async function syncGroup(cache, user, book, people, device, writer) {
  if (!book.contacts || book.readOnly || !device.groupId || !user.trim())
    throw Error("请选择可写通讯录和专用分组");
  const binding = JSON.stringify([user.toLowerCase().trim(), book.url, device.groupId]);
  const owner = cache.get("group");
  if (owner && owner !== binding) throw Error("分组已绑定其他账户或通讯录，请检查原绑定");
  const members = await device.list();
  const local = new Map(members.map((m) => [m.key, m]));
  if (local.size !== members.length || members.some((m) => !m.key || m.id <= 0))
    throw Error("系统联系人标识不唯一");
  if (!owner) {
    if (members.length) throw Error("首次绑定需要空分组，请先移出已有联系人");
    cache.set("group", binding);
  }
  const counts = { pulled: 0, pushed: 0, missing: 0, conflicts: 0, skipped: 0 };
  const seen = /* @__PURE__ */ new Set();
  const linked = /* @__PURE__ */ new Set();
  for (const person of people) {
    if (!person.url.startsWith(book.url) || !person.etag || seen.has(person.url))
      throw Error("异常的云端名片来源");
    seen.add(person.url);
    const key = "member:" + person.url;
    const raw = cache.get(key);
    const prior = raw ? JSON.parse(raw) : void 0;
    const save = (m, etag) => {
      if (!m.key || m.id <= 0 || linked.has(m.key)) throw Error("系统合并了联系人，已暂停");
      cache.set(key, JSON.stringify({ id: m.id, key: m.key, etag, base: comparable(m.person) }));
      linked.add(m.key);
    };
    if (!prior) {
      if (!person.name && !person.family && !person.given && !person.company) {
        counts.skipped++;
        continue;
      }
      if (cache.get("pending:" + person.url)) {
        counts.conflicts++;
        continue;
      }
      cache.set("pending:" + person.url, "1");
      const m = await device.add(person);
      if (local.has(m.key)) throw Error("系统合并了联系人，已暂停");
      save(m, person.etag);
      cache.drop("pending:" + person.url);
      counts.pulled++;
      continue;
    }
    const current = local.get(prior.key);
    if (!current || current.id !== prior.id) {
      counts.missing++;
      continue;
    }
    if (linked.has(current.key)) throw Error("多个映射指向同一系统联系人");
    const changed = !equal(comparable(current.person), prior.base);
    if (changed && prior.etag !== person.etag) {
      counts.conflicts++;
      continue;
    }
    if (changed) {
      const latest = await device.read(current.key, current.id);
      if (latest.key !== current.key || latest.id !== current.id || !equal(comparable(latest.person), comparable(current.person))) {
        counts.conflicts++;
        continue;
      }
      const update = patch(person, prior.base, current.person);
      if (!update.name.trim()) {
        counts.skipped++;
        continue;
      }
      const tag = await writer.save(update, "mapped");
      save(current, tag || "");
      counts.pushed++;
    } else if (prior.etag !== person.etag) {
      const after = await device.update(current, person);
      if (after.key !== current.key || after.id !== current.id) throw Error("联系人归属发生变化");
      save(after, person.etag);
      counts.pulled++;
    } else linked.add(current.key);
  }
  return counts;
}
function compactPhone(value2) {
  return value2.replace(/[\s\u200b\u2060\u00ad\u2010-\u2015\u2212\ufe63\uff0d()（）.-]/g, "");
}
function phoneKey(value2) {
  return compactPhone(value2).replace(/^(?:\+86|0086)(?=1[3-9]\d{9}$)/, "");
}
function normalized(value2) {
  return value2.trim().replace(/\s+/g, " ").toLowerCase();
}
function phoneLabelKey(value2) {
  const label = normalized(value2);
  switch (label) {
    case "手机":
    case "电话":
    case "移动电话":
    case "移动":
    case "手机号码":
    case "cell":
    case "mobile":
    case "cellular":
    case "voice":
    case "iphone":
    case "other":
    case "其他":
    case "其它":
    case "默认":
    case "pref":
      return "";
    case "住宅电话":
    case "家庭电话":
    case "家庭":
    case "home":
      return "住宅";
    case "工作电话":
    case "work":
      return "工作";
    case "main":
    case "主要":
      return "主号码";
    default:
      return label;
  }
}
function contactName(p) {
  const full = p.name.trim();
  const family = p.family.trim(), given = p.given.trim();
  if (family && given && /^[\u3400-\u9fff\uf900-\ufaff]+$/.test(family + given)) {
    const compact = full.replace(/\s/g, "");
    if (compact === given + family || compact === family + given) return family + given;
  }
  if (full && !/^[-–—]$/.test(full)) return full;
  if (!family && !given) return p.company.trim();
  if (/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(family + given)) return family + given;
  return [given, family].filter(Boolean).join(" ");
}
function nameKey(p) {
  return normalized(contactName(p)).replace(/\s/g, "");
}
function reviewFacts(p) {
  const unique = (values2) => [...new Set(values2.filter(Boolean))].sort();
  const name2 = nameKey(p);
  const labeled = (values2, labels, labelKey) => unique(values2.flatMap((value2, i) => {
    if (!value2) return [];
    const label = labelKey(labels[i] || "");
    const base = JSON.stringify([value2]);
    return label ? [base, JSON.stringify([value2, label])] : [base];
  }));
  const values = [
    name2,
    p.nickname.trim(),
    p.company.trim(),
    p.job.trim(),
    p.birthday.trim(),
    p.note.trim().replace(/\r\n?/g, "\n"),
    labeled(p.phones.map(phoneKey), p.phoneLabels, phoneLabelKey),
    labeled(p.emails.map(normalized), p.emailLabels, emailLabelKey),
    labeled(p.addresses.map(addressKey), p.addressLabels, addressLabelKey)
  ];
  return values.flatMap((value2, index) => (Array.isArray(value2) ? value2 : [value2]).filter(Boolean).map((item) => JSON.stringify([index, item])));
}
function emailLabelKey(value2) {
  const label = normalized(value2);
  return ["邮箱", "电子邮件", "email", "internet"].includes(label) ? "" : label;
}
function addressLabelKey(value2) {
  return normalized(value2) === "地址" ? "" : normalized(value2);
}
function addressKey(value2) {
  return normalized(value2.join(" "));
}
function reviewSignature(p) {
  return JSON.stringify(reviewFacts(p));
}
function onlyPhoneLabelsDiffer(a, b) {
  return reviewSignature({ ...a, phoneLabels: [] }) === reviewSignature({ ...b, phoneLabels: [] });
}
function includesFacts(full, part) {
  const values = new Set(reviewFacts(full));
  return reviewFacts(part).every((value2) => values.has(value2));
}
function supplement(target, source) {
  if (!includesFacts(source, target) || includesFacts(target, source)) return;
  const out = { ...target };
  for (const k of [...singleKeys, "note"]) {
    if (!out[k].trim() && source[k].trim()) out[k] = source[k];
  }
  const keepLabel = () => "keep";
  const phones = union(target.phones, source.phones, target.phoneLabels, source.phoneLabels, phoneKey, keepLabel);
  out.phones = phones.values;
  out.phoneLabels = phones.labels;
  const emails = union(target.emails, source.emails, target.emailLabels, source.emailLabels, normalized, keepLabel);
  out.emails = emails.values;
  out.emailLabels = emails.labels;
  const addresses = union(target.addresses, source.addresses, target.addressLabels, source.addressLabels, addressKey, keepLabel);
  out.addresses = addresses.values;
  out.addressLabels = addresses.labels;
  if (out.url && !out.name.trim()) out.name = contactName(target);
  if (reviewSignature(out) === reviewSignature(source)) return out;
}
function namedNumbers(p) {
  const name2 = nameKey(p);
  return name2 ? p.phones.map(phoneKey).filter(Boolean).map((n) => JSON.stringify([name2, n])) : [];
}
function duplicateReason(p, phone, cloud, source) {
  const reasons = /* @__PURE__ */ new Set();
  for (const token of identity(p)) {
    const label = token.startsWith("tel:") ? "电话" : token.startsWith("mail:") ? "邮箱" : "姓名";
    if ((phone.get(token)?.length ?? 0) > (source === "phone" ? 1 : 0)) reasons.add("手机有相同" + label);
    if ((cloud.get(token)?.length ?? 0) > (source === "cloud" ? 1 : 0)) reasons.add("iCloud 有相同" + label);
  }
  return [...reasons].join("、");
}
function identity(p) {
  const display = contactName(p) || p.company;
  return [
    ...p.phones.map(phoneKey).filter(Boolean).map((v) => "tel:" + v),
    ...p.emails.map((v) => v.trim().toLowerCase()).filter(Boolean).map((v) => "mail:" + v),
    display.trim() ? "name:" + display.replace(/\s/g, "").toLowerCase() : ""
  ].filter(Boolean);
}
function fields(p) {
  if (!p) return {};
  const labels = (values, names) => values.map((v, i) => v && (names[i] ? names[i] + " " : "") + v).filter(Boolean).join("\n");
  return {
    姓名: contactName(p),
    昵称: p.nickname,
    公司: p.company,
    职位: p.job,
    电话: labels(p.phones.map(compactPhone), p.phoneLabels),
    邮箱: labels(p.emails, p.emailLabels),
    地址: labels(p.addresses.map((a) => a.join(" ").trim()), p.addressLabels),
    生日: p.birthday,
    备注: p.note,
    头像: p.photo ? "包含头像" : ""
  };
}
function sameContent(a, b) {
  const left = comparable(a), right = comparable(b);
  left.websites = right.websites = [];
  left.phones = left.phones.map(compactPhone);
  right.phones = right.phones.map(compactPhone);
  return Object.keys(left).every((k) => equal(left[k], right[k]));
}
function displayName(p) {
  return contactName(p) || p.company || p.nickname || compactPhone(p.phones[0] || "") || p.emails[0] || "";
}
var singleFields = {
  nickname: "昵称",
  company: "公司",
  job: "职位",
  birthday: "生日"
};
var singleKeys = Object.keys(singleFields);
function conflictsFor(local, remote) {
  const conflicts = singleKeys.filter((k) => local[k].trim() && remote[k].trim() && local[k].trim() !== remote[k].trim()).map((key) => ({ key, label: singleFields[key], phone: local[key], cloud: remote[key] }));
  if (nameKey(local) && nameKey(remote) && nameKey(local) !== nameKey(remote)) {
    conflicts.unshift({ key: "name", label: "姓名", phone: contactName(local), cloud: contactName(remote) });
  }
  return conflicts;
}
function union(cloud, phone, cloudLabels, phoneLabels, token, labelKey = normalized) {
  const values = cloud.slice();
  const labels = cloud.map((_, i) => cloudLabels[i] || "");
  const seen = new Map(values.map((v, i) => [token(v), i]));
  phone.forEach((value2, i) => {
    const id = token(value2);
    if (!id) return;
    const at = seen.get(id);
    if (at === void 0) {
      seen.set(id, values.length);
      values.push(value2);
      labels.push(phoneLabels[i] || "");
    } else if (!labelKey(labels[at]) && labelKey(phoneLabels[i] || "")) labels[at] = phoneLabels[i];
  });
  return { values, labels };
}
function mergePerson(local, remote, choices) {
  const out = { ...remote };
  if (nameKey(local) && nameKey(local) !== nameKey(remote)) {
    if (!nameKey(remote) || choices.includes("name:phone")) {
      out.name = contactName(local);
      out.family = local.family;
      out.given = local.given;
    } else if (!choices.includes("name:cloud")) throw Error("请先选择要保留的姓名");
  }
  for (const k of singleKeys) {
    const phone = local[k].trim(), cloud = remote[k].trim();
    if (!phone) continue;
    if (!cloud || choices.includes(k + ":phone")) out[k] = local[k];
    else if (phone !== cloud && !choices.includes(k + ":cloud")) throw Error("请先选择冲突字段");
  }
  const phones = union(remote.phones, local.phones, remote.phoneLabels, local.phoneLabels, phoneKey, phoneLabelKey);
  out.phones = phones.values;
  out.phoneLabels = phones.labels;
  const mail = union(remote.emails, local.emails, remote.emailLabels, local.emailLabels, normalized, emailLabelKey);
  out.emails = mail.values;
  out.emailLabels = mail.labels;
  const addresses = union(
    remote.addresses,
    local.addresses,
    remote.addressLabels,
    local.addressLabels,
    (a) => a.map((v) => v.trim()).join(";").replace(/;+$/, ""),
    addressLabelKey
  );
  out.addresses = addresses.values;
  out.addressLabels = addresses.labels;
  const note = local.note.trim();
  const cloudNote = remote.note.trim();
  if (note && !("\n\n" + cloudNote + "\n\n").includes("\n\n" + note + "\n\n")) {
    out.note = !cloudNote || ("\n\n" + note + "\n\n").includes("\n\n" + cloudNote + "\n\n") ? local.note : remote.note + "\n\n" + local.note;
  }
  if (!out.name.trim() || /^[-–—]$/.test(out.name.trim())) {
    out.name = displayName(out);
  }
  return out;
}
function indexPeople(items, person) {
  const result = /* @__PURE__ */ new Map();
  for (const item of items) {
    for (const token of new Set(identity(person(item)))) {
      if (!result.has(token)) result.set(token, []);
      result.get(token).push(item);
    }
  }
  return result;
}
var ContactReview = class {
  constructor(cache, user, book, device) {
    this.cache = cache;
    this.book = book;
    this.device = device;
    this.changes = /* @__PURE__ */ new Map();
    this.versions = /* @__PURE__ */ new Map();
    this.uploaded = /* @__PURE__ */ new Set();
    if (!book.contacts || !user.trim()) throw Error("通讯录无效");
    const binding = cache.get("group");
    const owner = binding ? JSON.parse(binding) : [];
    this.legacy = owner[0] === user.trim().toLowerCase() && owner[1] === book.url;
    this.scope = "member:" + JSON.stringify([user.trim().toLowerCase(), book.url]) + ":";
  }
  mappingUrl(key) {
    if (key.startsWith(this.scope)) return key.slice(this.scope.length);
    if (this.legacy && key.startsWith("member:" + this.book.url)) return key.slice("member:".length);
    return void 0;
  }
  forgetMapping(url) {
    this.cache.drop(this.scope + url);
    if (this.legacy) this.cache.drop("member:" + url);
  }
  card(remote, local, status = "", blocked = false, prior, duplicateHint = "", uncertain = false, uniqueMatch = false) {
    const paired = !!(remote && local);
    const kind = uncertain || blocked ? "待核对" : paired ? "两端都有" : remote ? "仅 iCloud" : "仅手机";
    const id = remote?.url || "local:" + local.id;
    const title = local && displayName(local.person) || remote && displayName(remote) || "未命名";
    const phone = [], cloud = [];
    const left = fields(local?.person), right = fields(remote);
    const matched = !!(remote && local && !prior && !blocked);
    let hasChanges = false;
    for (const field of /* @__PURE__ */ new Set([...Object.keys(left), ...Object.keys(right)])) {
      const changed = field === "姓名" && local && remote ? nameKey(local.person) !== nameKey(remote) : (left[field] || "") !== (right[field] || "");
      if (!changed && !(left[field] && (field === "姓名" || matched && ["电话", "邮箱"].includes(field)))) continue;
      if (changed && field !== "头像") hasChanges = true;
      if (local) phone.push(field + "  " + (left[field] || "—"));
      if (remote) cloud.push(field + "  " + (right[field] || "—"));
    }
    let upload;
    if (local && !this.book.readOnly && !blocked && displayName(local.person)) {
      const source = { ...local.person, name: displayName(local.person), websites: remote?.websites ?? [] };
      upload = remote ? patch(remote, remote, source) : source;
      if (remote) {
        if (nameKey(remote) && nameKey(remote) === nameKey(local.person)) {
          upload.name = remote.name.trim() ? remote.name : contactName(remote);
          upload.family = remote.family;
          upload.given = remote.given;
        }
        upload.phones = upload.phones.map((value2, i) => value2 && compactPhone(value2) === compactPhone(remote.phones[i] || "") ? remote.phones[i] : value2);
      }
    }
    const diff = {
      id,
      paired,
      title,
      kind,
      phone,
      cloud,
      status,
      duplicateHint,
      canDelete: !blocked && !uncertain && (remote ? !local && !this.book.readOnly && /^"[^"\r\n]+"$/.test(remote.etag) : !!local),
      canUpload: !!upload && (!remote || hasChanges),
      canDownload: !blocked && !!remote && !!displayName(remote) && (!local || hasChanges || !!remote.photo),
      canMerge: !!(local && remote && upload && hasChanges && !blocked),
      conflicts: local && remote ? conflictsFor(local.person, remote) : []
    };
    if (this.book.readOnly && !blocked) diff.status = remote ? diff.status + " · iCloud 只读" : "iCloud 只读，无法上传";
    if (remote && local && !blocked && !uncertain && onlyPhoneLabelsDiffer(local.person, remote)) {
      diff.status = "已匹配同一联系人，仅电话标签不同" + (this.book.readOnly ? " · iCloud 只读" : "");
      diff.canMerge = false;
    }
    const change = { remote, local, upload, diff };
    if (local && remote && (prior || uniqueMatch) && !blocked && !uncertain && !duplicateHint && nameKey(local.person) && nameKey(local.person) === nameKey(remote) && (!prior || includesFacts(local.person, prior.base) && includesFacts(remote, prior.base)) && !this.cache.get("pending:" + remote.url) && !this.cache.get("pending:" + this.scope + local.key)) {
      if (diff.canDownload) change.addition = supplement(local.person, remote);
      if (!change.addition && diff.canUpload && /^"[^"\r\n]+"$/.test(remote.etag)) {
        change.addition = supplement(remote, local.person);
      }
    }
    this.changes.set(id, change);
    return diff;
  }
  async preview(people, items, onCompare) {
    this.changes.clear();
    this.uploaded.clear();
    this.versions = new Map(items.map((i) => [i.url, i.etag]));
    const members = await this.device.list();
    await onCompare?.();
    const byKey = new Map(members.map((m) => [m.key, m]));
    if (members.length !== byKey.size) throw Error("系统联系人标识重复");
    const existing = indexPeople(members, (m) => m.person);
    const cloud = indexPeople(people, (p) => p);
    const cloudContent = new Set(people.map(reviewSignature));
    const phoneContent = new Set(members.map((m) => reviewSignature(m.person)));
    const reserved = /* @__PURE__ */ new Set();
    const missingCloud = /* @__PURE__ */ new Map();
    for (const [key, raw] of this.cache.memberRecords()) {
      const m = JSON.parse(raw);
      const url = this.mappingUrl(key);
      if (url && !this.versions.has(url) && byKey.get(m.key)?.id === m.id && (!missingCloud.has(m.key) || missingCloud.get(m.key) === url)) {
        missingCloud.set(m.key, url);
      } else reserved.add(m.key);
    }
    const results = [];
    const used = /* @__PURE__ */ new Set();
    const matched = /* @__PURE__ */ new Map();
    const candidates = /* @__PURE__ */ new Map();
    const phonePairs = /* @__PURE__ */ new Map();
    const cloudPairs = /* @__PURE__ */ new Map();
    for (const member of members) {
      for (const key of new Set(namedNumbers(member.person))) {
        phonePairs.set(key, [...phonePairs.get(key) || [], member]);
      }
    }
    for (const person of people) {
      for (const key of new Set(namedNumbers(person))) cloudPairs.set(key, (cloudPairs.get(key) || 0) + 1);
    }
    const exact = /* @__PURE__ */ new Set();
    const uniqueMatches = /* @__PURE__ */ new Set();
    const nameOnly = /* @__PURE__ */ new Set();
    const ambiguous = /* @__PURE__ */ new Set();
    const contacts = (p) => identity(p).filter((t) => !t.startsWith("name:"));
    for (const remote of people) {
      const pairs = /* @__PURE__ */ new Set();
      for (const key of namedNumbers(remote)) {
        const local = phonePairs.get(key);
        if (local?.length === 1 && cloudPairs.get(key) === 1) pairs.add(local[0]);
      }
      const keys = new Set(contacts(remote).flatMap((t) => existing.get(t) || []));
      if (!keys.size && nameKey(remote)) {
        const name2 = "name:" + nameKey(remote);
        const locals = existing.get(name2);
        if (locals?.length === 1 && cloud.get(name2)?.length === 1 && (!contacts(remote).length || !contacts(locals[0].person).length) && !contacts(locals[0].person).some((t) => cloud.has(t)) && !reserved.has(locals[0].key) && !missingCloud.has(locals[0].key)) {
          matched.set(remote.url, locals[0]);
          nameOnly.add(remote.url);
        }
        continue;
      }
      if (pairs.size > 1 || !pairs.size && keys.size !== 1) continue;
      const member = pairs.size ? [...pairs][0] : [...keys][0];
      if (reserved.has(member.key) || missingCloud.has(member.key)) continue;
      if (pairs.size) exact.add(remote.url);
      const reverse = new Set(contacts(member.person).flatMap((t) => cloud.get(t) || []));
      if (keys.size === 1 && reverse.size === 1 && contacts(remote).some((t) => cloud.get(t)?.length === 1 && existing.get(t)?.length === 1)) {
        uniqueMatches.add(remote.url);
      } else ambiguous.add(remote.url);
      matched.set(remote.url, member);
      candidates.set(member.key, [...candidates.get(member.key) || [], remote.url]);
    }
    for (const remote of people) {
      if (!remote.url.startsWith(this.book.url) || !remote.etag || this.versions.get(remote.url) !== remote.etag)
        throw Error("名片来源不匹配");
      const raw = this.cache.get(this.scope + remote.url) || this.legacy && this.cache.get("member:" + remote.url);
      if (raw) {
        const prior = JSON.parse(raw);
        if (used.has(prior.key)) throw Error("多张名片关联同一联系人，请核对");
        used.add(prior.key);
        const local2 = byKey.get(prior.key);
        if (!local2 || local2.id !== prior.id) {
          const ambiguous2 = !!local2 || members.some((m) => m.id === prior.id) || identity(remote).some((t) => existing.has(t)) || !!this.cache.get("pending:" + remote.url);
          if (ambiguous2) {
            results.push(this.card(remote, void 0, "原系统联系人标识变化，请先核对", true));
          } else {
            const diff2 = this.card(remote, void 0, "手机端已找不到原联系人，可恢复到手机或从 iCloud 删除");
            this.changes.get(diff2.id).orphanUrl = remote.url;
            results.push(diff2);
          }
          continue;
        }
        if (reviewSignature(local2.person) === reviewSignature(remote)) {
          if (prior.etag !== remote.etag || reviewSignature(prior.base) !== reviewSignature(local2.person)) {
            this.cache.set(this.scope + remote.url, JSON.stringify({
              id: local2.id,
              key: local2.key,
              etag: remote.etag,
              base: comparable(local2.person)
            }));
          }
          continue;
        }
        const edited = reviewSignature(local2.person) !== reviewSignature(prior.base);
        const changed = remote.etag !== prior.etag;
        if (!edited && !changed) continue;
        const status = edited && changed ? "两端均有修改，请核对差异" : edited ? "手机有修改" : "iCloud 有修改";
        const diff = this.card(remote, local2, status, false, prior);
        if (diff.phone.length) results.push(diff);
        continue;
      }
      const local = matched.get(remote.url);
      if (this.cache.get("pending:" + remote.url)) {
        results.push(this.card(remote, void 0, "上次导入未确认，请核对", true));
      } else if (local && nameOnly.has(remote.url) && !used.has(local.key) && !candidates.has(local.key)) {
        used.add(local.key);
        if (reviewSignature(local.person) !== reviewSignature(remote)) {
          results.push(this.card(remote, local, "仅姓名相同，缺少共同电话或邮箱。请先确认是同一人", false, void 0, "", true));
        }
      } else if (local && candidates.get(local.key)?.length === 1 && (exact.has(remote.url) || uniqueMatches.has(remote.url))) {
        used.add(local.key);
        const shared = ambiguous.has(remote.url);
        const differentName = !nameKey(remote) || nameKey(remote) !== nameKey(local.person);
        if (reviewSignature(local.person) === reviewSignature(remote)) {
          if (shared || differentName) continue;
          this.cache.set(this.scope + remote.url, JSON.stringify({
            id: local.id,
            key: local.key,
            etag: remote.etag,
            base: comparable(local.person)
          }));
        } else {
          const message = shared ? "联系方式涉及多人，已按姓名和号码列出候选，请核实身份" : differentName ? "电话或邮箱相同，姓名不一致，请核实身份" : "姓名和联系方式一致，其他信息有差异";
          results.push(this.card(remote, local, message, false, void 0, "", shared || differentName, uniqueMatches.has(remote.url)));
        }
      } else {
        if (phoneContent.has(reviewSignature(remote))) continue;
        const reason = duplicateReason(remote, existing, cloud, "cloud");
        results.push(this.card(
          remote,
          void 0,
          reason || "可导入系统通讯录",
          false,
          void 0,
          reason,
          identity(remote).some((t) => existing.has(t))
        ));
      }
    }
    for (const local of members) {
      if (used.has(local.key) || reserved.has(local.key)) continue;
      if (cloudContent.has(reviewSignature(local.person))) continue;
      const reason = duplicateReason(local.person, existing, cloud, "phone");
      const pending = this.cache.get("pending:" + this.scope + local.key);
      const orphan = missingCloud.get(local.key);
      const status = pending ? "上次上传结果待核对" : reason || (orphan ? "iCloud 已找不到原名片，可重新上传或从手机删除" : "可新增到 iCloud");
      const diff = this.card(
        void 0,
        local,
        status,
        !!pending,
        void 0,
        reason,
        identity(local.person).some((t) => cloud.has(t))
      );
      if (orphan) this.changes.get(diff.id).orphanUrl = orphan;
      results.push(diff);
    }
    return results;
  }
  additions() {
    return [...this.changes].filter(([, c]) => c.addition).map(([id]) => id);
  }
  async applyAddition(id, tags, writer) {
    const c = this.changes.get(id);
    if (!c?.remote || !c.local || !c.addition) throw Error("需要人工核对");
    const { local, remote, addition } = c;
    if (tags.get(remote.url) !== remote.etag) throw Error("云端名片已变化");
    const current = await this.device.read(local.key, local.id);
    if (current.key !== local.key || current.id !== local.id) throw Error("手机名片标识已变化");
    const alreadyComplete = !addition.url && reviewSignature(current.person) === reviewSignature(remote);
    if (!alreadyComplete && reviewSignature(current.person) !== reviewSignature(local.person))
      throw Error("手机名片已变化");
    let result = current;
    let etag = remote.etag;
    if (addition.url) {
      etag = await writer.save(addition, "mapped");
      this.versions.set(remote.url, etag);
    } else if (!alreadyComplete) {
      const update = supplement(current.person, remote);
      if (!update) throw Error("手机名片已变化");
      result = await this.device.update(current, update);
      if (result.key !== local.key || result.id !== local.id || !includesFacts(result.person, addition))
        throw Error("手机名片写入未确认");
    }
    this.cache.set(this.scope + remote.url, JSON.stringify({
      id: result.id,
      key: result.key,
      etag,
      base: comparable(result.person)
    }));
    this.changes.delete(id);
    return alreadyComplete ? "unchanged" : addition.url ? "cloud" : "phone";
  }
  async deleteOne(id, fresh, skipped, removeCloud) {
    const change = this.changes.get(id);
    if (!change?.diff.canDelete) throw Error("无法确认联系人只存在于一端，请重新核对");
    const { remote, local, orphanUrl } = change;
    const members = await this.device.list();
    for (const [key, raw] of this.cache.memberRecords()) {
      const prior = JSON.parse(raw);
      const mapped = this.mappingUrl(key);
      if (remote && mapped === remote.url && (orphanUrl !== remote.url || members.some((m) => m.key === prior.key || m.id === prior.id))) throw Error("原手机联系人可能已恢复，请重新核对");
      if (local && prior.key === local.key && (!orphanUrl || mapped !== orphanUrl || prior.id !== local.id))
        throw Error("手机联系人还有其他绑定，已取消删除");
    }
    if (remote && !local) {
      const current = fresh.find((p) => p.url === remote.url);
      if (!current || current.etag !== remote.etag || this.book.readOnly || this.cache.get("pending:" + remote.url))
        throw Error("云端名片已变化，请重新核对");
      const phone = indexPeople(members, (m) => m.person);
      if (identity(current).some((t) => phone.has(t))) throw Error("手机上可能已有此人，已取消删除");
      await removeCloud(remote.url, remote.etag);
      this.versions.delete(remote.url);
    } else if (local && !remote) {
      const cloud = indexPeople(fresh, (p) => p);
      if (skipped || identity(local.person).some((t) => cloud.has(t)) || orphanUrl && fresh.some((p) => p.url === orphanUrl) || this.cache.get("pending:" + this.scope + local.key))
        throw Error("无法确认云端是否已有此人，已取消删除");
      const current = members.find((m) => m.key === local.key && m.id === local.id);
      if (!current || !equal(current, local)) throw Error("手机名片已变化，请重新核对");
      await this.device.remove(local);
    } else throw Error("两端名片不能执行单端删除");
    if (orphanUrl) this.forgetMapping(orphanUrl);
    this.changes.delete(id);
  }
  async applyOne(id, direction, tags, writer, uuid, choices = []) {
    const change = this.changes.get(id);
    if (!change) throw Error("请重新核对名片");
    const { remote, local, upload, diff } = change;
    const allowed = direction === "upload" ? diff.canUpload : direction === "download" ? diff.canDownload : direction === "merge" && diff.canMerge;
    if (!allowed) throw Error("该操作不可用");
    if (remote && remote.etag !== tags.get(remote.url)) throw Error("云端已变化，请重新核对");
    if (local) {
      const latest = await this.device.read(local.key, local.id);
      if (!equal(latest, local)) throw Error("手机名片已变化，请重新核对");
    }
    let url = remote?.url || "";
    let etag = remote?.etag || "";
    let member = local;
    let pending = "";
    if (direction === "merge" && local && remote) {
      const merged = mergePerson(local.person, remote, choices);
      const changeCloud = !sameContent(remote, merged);
      if (changeCloud) {
        etag = await writer.save(merged, uuid);
        this.versions.set(url, etag);
      }
      try {
        if (!sameContent(local.person, merged)) {
          member = await this.device.update(local, { ...merged, websites: local.person.websites, photo: "" });
          if (member.id !== local.id || member.key !== local.key) throw Error("系统联系人身份变化");
        }
      } catch (error) {
        if (changeCloud) {
          this.changes.delete(id);
          throw Error("iCloud 已保存，手机结果未确认。请返回并重新核对这位联系人。");
        }
        throw error;
      }
    } else if (direction === "upload" && upload) {
      if (!remote) {
        if (this.uploaded.has(reviewSignature(upload))) throw Error("本次已上传相同名片，请重新核对");
        if (this.versions.size !== tags.size || [...tags].some(([u, t]) => !this.versions.has(u) || this.versions.get(u) && this.versions.get(u) !== t))
          throw Error("通讯录已变化，请返回后重新点「同步」");
        pending = "pending:" + this.scope + local.key;
        if (this.cache.get(pending)) throw Error("上次上传结果待核对");
        url = this.book.url + uuid + ".vcf";
        this.cache.set(pending, url);
      }
      etag = await writer.save(upload, uuid);
      this.uploaded.add(reviewSignature(upload));
      this.versions.set(url, etag);
    } else if (direction === "download" && remote) {
      if (local) {
        member = await this.device.update(local, { ...remote, websites: local.person.websites });
        if (member.key !== local.key || member.id !== local.id) throw Error("联系人身份发生变化");
      } else {
        const existing = await this.device.list();
        const tokens = indexPeople(existing, (m) => m.person);
        pending = "pending:" + remote.url;
        if (!diff.duplicateHint && identity(remote).some((t) => tokens.has(t)) || existing.some((m) => reviewSignature(m.person) === reviewSignature(remote)) || this.cache.get(pending))
          throw Error("可能存在重复联系人，请重新核对");
        this.cache.set(pending, "1");
        member = await this.device.add({ ...remote, websites: [] });
        if (existing.some((m) => m.key === member.key)) throw Error("系统合并了已有联系人");
      }
    }
    if (!member || !member.key || member.id <= 0 || !url) throw Error("无法确认联系人身份");
    this.cache.set(this.scope + url, JSON.stringify({
      id: member.id,
      key: member.key,
      etag,
      base: comparable(member.person)
    }));
    if (pending) this.cache.drop(pending);
    if (change.orphanUrl && change.orphanUrl !== url) this.forgetMapping(change.orphanUrl);
    this.changes.delete(id);
  }
};

// src/index.ts
function accountKey(user, book) {
  if (book.contacts || !user.trim()) throw Error("日历账户无效");
  return "HarborDAV/" + encodeURIComponent(user.trim().toLowerCase()) + "/" + encodeURIComponent(book.url);
}
function titleFor(book) {
  return ("iCloud · " + book.title).slice(0, 64);
}
function fingerprint(e) {
  return JSON.stringify([
    e.title,
    e.start,
    e.end,
    e.allDay,
    e.place,
    e.notes,
    e.repeat,
    [...e.reminder].sort(),
    e.protectedFields
  ]);
}
function assertCalendar(user, book, cal, state) {
  const key = accountKey(user, book);
  const b = cal.binding();
  if (book.readOnly || b.type !== "caldav" && b.type !== "local" || b.type !== (state.calendarType ?? "caldav") || key !== b.key || key !== state.key || b.id <= 0 || state.calendarId !== b.id)
    throw Error("独立 iCloud 日历身份不匹配，已停止");
}
function newSnapshot(user, book, cal) {
  const binding = cal.binding();
  const s = {
    key: accountKey(user, book),
    calendarId: binding.id,
    calendarType: binding.type === "local" ? "local" : "caldav",
    links: [],
    pending: []
  };
  assertCalendar(user, book, cal, s);
  return s;
}
var CalendarSync = class {
  constructor(user, book, wire, cal, store) {
    this.user = user;
    this.book = book;
    this.cal = cal;
    this.store = store;
    this.observed = "";
    this.dav = new Dav(wire);
  }
  // Create directly in the selected iCloud collection, then pull through the normal sync path.
  async create(state, title, when, minutes, uuid) {
    assertCalendar(this.user, this.book, this.cal, state);
    const m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)$/.exec(when);
    if (!m || !title.trim() || !Number.isInteger(minutes) || minutes <= 0 || minutes > 1440 || !/^[a-zA-Z0-9-]+$/.test(uuid))
      throw Error("请填写标题、当地时间 YYYY-MM-DD HH:mm 和 1–1440 分钟的时长");
    const date = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    if ([date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getHours(), date.getMinutes()].some(
      (n, i) => n !== +m[i + 1]
    ))
      throw Error("该日期或时间不存在");
    const start = date.getTime();
    const data = eventData("", {
      uid: uuid,
      id: 0,
      title: title.trim(),
      start,
      end: start + minutes * 6e4,
      allDay: false,
      place: "",
      notes: "",
      repeat: "",
      reminder: [],
      protectedFields: false
    });
    await this.dav.write(this.book, this.book.url + uuid + ".ics", "*", data);
  }
  // A missing local row is only a candidate. Never infer an iCloud DELETE from a scan.
  async confirmDeletion(state, url) {
    assertCalendar(this.user, this.book, this.cal, state);
    const row = state.pending.find((p) => p.url === url);
    const link = state.links.find((p) => p.url === url);
    if (!row || !link || link.etag !== row.etag || link.id !== row.id || !link.etag || (await this.cal.list()).some((e) => e.id === row.id || e.uid === row.uid))
      throw Error("删除条件已变化，请重新同步");
    const [item] = await this.dav.fetch(this.book, [url]);
    const remote = parseEvent(item.body);
    if (remote.protectedFields || remote.uid !== link.uid || item.etag !== link.etag)
      throw Error("日程已变更或受保护，未删除");
    await this.dav.write(this.book, url, item.etag, "");
    state.links = state.links.filter((p) => p.url !== url);
    state.pending = state.pending.filter((p) => p.url !== url);
    this.store.save(state);
  }
  // Only compare local rows. Repeated unsupported rows must not trigger a DAV loop.
  localVersion(rows) {
    return JSON.stringify(rows.slice().sort((a, b) => a.id - b.id).map((e) => [e.id, e.uid, fingerprint(e)]));
  }
  async localChanged(state) {
    assertCalendar(this.user, this.book, this.cal, state);
    return this.localVersion(await this.cal.list()) !== this.observed;
  }
  async run(state, enabled = () => true) {
    const checkEnabled = () => {
      if (!enabled()) throw Error("日历同步已暂停");
    };
    checkEnabled();
    assertCalendar(this.user, this.book, this.cal, state);
    const locals = await this.cal.list();
    const counts = {
      pulled: 0,
      pushed: 0,
      skipped: 0,
      conflicts: 0,
      missing: 0,
      localRows: locals.length,
      unlinkedRows: 0,
      remoteUnsupported: 0,
      editUnsupported: 0,
      identifiedRows: 0,
      protectedRows: 0,
      invalidRows: 0
    };
    const byId = new Map(locals.map((e) => [e.id, e]));
    const byUrl = new Map(state.links.map((l) => [l.url, l]));
    const used = new Set(state.links.map((l) => l.id));
    if (byId.size !== locals.length || locals.some((e) => e.id <= 0) || used.size !== state.links.length || byUrl.size !== state.links.length)
      throw Error("重复日程映射，未执行同步");
    checkEnabled();
    const index = await this.dav.index(this.book);
    const need = [];
    for (const [url, tag] of index) {
      const link = byUrl.get(url);
      const local = link && byId.get(link.id);
      if (!link || link.etag !== tag || local && fingerprint(local) !== link.base) need.push(url);
    }
    checkEnabled();
    const changes = await this.dav.fetch(this.book, need);
    checkEnabled();
    const check = await this.cal.list();
    assertCalendar(this.user, this.book, this.cal, state);
    if (check.length !== locals.length || check.some((e) => {
      const before = byId.get(e.id);
      return !before || before.uid !== e.uid || fingerprint(before) !== fingerprint(e);
    }))
      throw Error("同步期间系统日历有变化，请重试");
    state.pending = [];
    const remove = (l) => {
      state.links = state.links.filter((x) => x !== l);
      this.store.save(state);
    };
    for (const link of [...state.links]) {
      const local = byId.get(link.id);
      if (local?.uid && local.uid !== link.uid) {
        counts.conflicts++;
        continue;
      }
      if (!index.has(link.url)) {
        if (!link.etag) {
          checkEnabled();
          if (!local || local.uid || !await this.dav.gone(this.book, link.url)) {
            counts.conflicts++;
            continue;
          }
          const retry = eventData("", { ...local, uid: link.uid });
          checkEnabled();
          link.etag = await this.dav.write(this.book, link.url, "*", retry);
          link.base = fingerprint(local);
          this.store.save(state);
          counts.pushed++;
          continue;
        }
        checkEnabled();
        if (local && fingerprint(local) !== link.base || !await this.dav.gone(this.book, link.url)) {
          counts.conflicts++;
          continue;
        }
        if (local) {
          assertCalendar(this.user, this.book, this.cal, state);
          checkEnabled();
          const latest = (await this.cal.list()).find((e) => e.id === local.id);
          if (!latest || fingerprint(latest) !== link.base || latest.uid !== local.uid) {
            counts.conflicts++;
            continue;
          }
          checkEnabled();
          await this.cal.remove(local.id);
          byId.delete(local.id);
          counts.pulled++;
        }
        remove(link);
        continue;
      }
      if (!local) {
        if (index.get(link.url) === link.etag && !locals.some((e) => e.uid === link.uid))
          state.pending.push(link);
        else counts.conflicts++;
      }
    }
    const seen = new Set(state.links.map((l) => l.uid));
    const unlinked = /* @__PURE__ */ new Map();
    const unlinkedExact = /* @__PURE__ */ new Map();
    for (const e of locals) {
      if (used.has(e.id)) continue;
      if (e.uid) unlinked.set(e.uid, [...unlinked.get(e.uid) || [], e]);
      unlinkedExact.set(fingerprint(e), [...unlinkedExact.get(fingerprint(e)) || [], e]);
    }
    for (const item of changes) {
      const link = byUrl.get(item.url);
      const local = link && byId.get(link.id);
      if (link && (!local || local.uid && local.uid !== link.uid)) continue;
      let event;
      try {
        event = parseEvent(item.body);
      } catch {
        counts.remoteUnsupported++;
        continue;
      }
      if (link && local) {
        if (event.uid !== link.uid) {
          counts.conflicts++;
          continue;
        }
        const changed = fingerprint(local) !== link.base;
        if (changed && fingerprint(local) === fingerprint(event)) {
          link.etag = item.etag;
          link.base = fingerprint(local);
        } else if (changed) {
          if (item.etag !== link.etag) {
            counts.conflicts++;
            continue;
          }
          let data;
          try {
            data = eventData(item.body, { ...local, uid: link.uid });
          } catch {
            counts.editUnsupported++;
            continue;
          }
          assertCalendar(this.user, this.book, this.cal, state);
          checkEnabled();
          link.etag = await this.dav.write(this.book, item.url, link.etag, data);
          link.base = fingerprint(local);
          counts.pushed++;
        } else if (fingerprint(event) === link.base) {
          link.etag = item.etag;
        } else {
          assertCalendar(this.user, this.book, this.cal, state);
          event.id = link.id;
          checkEnabled();
          await this.cal.update(event);
          byId.set(event.id, event);
          link.base = fingerprint(event);
          link.etag = item.etag;
          counts.pulled++;
        }
      } else {
        if (seen.has(event.uid)) {
          counts.conflicts++;
          continue;
        }
        const matches = unlinked.get(event.uid) || [];
        const exactMatches = unlinkedExact.get(fingerprint(event)) || [];
        if (matches.length > 1 || matches.length && fingerprint(matches[0]) !== fingerprint(event) || !matches.length && exactMatches.length > 1) {
          counts.conflicts++;
          continue;
        }
        const existing = matches[0] || exactMatches[0];
        if (existing && used.has(existing.id)) {
          counts.conflicts++;
          continue;
        }
        assertCalendar(this.user, this.book, this.cal, state);
        checkEnabled();
        const id = existing?.id || await this.cal.insert(event);
        if (id <= 0 || used.has(id)) throw Error("系统未确认新日程");
        if (!existing) byId.set(id, { ...event, id });
        seen.add(event.uid);
        used.add(id);
        state.links.push({ url: item.url, etag: item.etag, uid: event.uid, id, base: fingerprint(event) });
        counts.pulled++;
      }
    }
    this.store.save(state);
    for (const local of locals) {
      if (used.has(local.id)) continue;
      counts.unlinkedRows++;
      if (local.repeat || local.protectedFields) {
        counts.protectedRows++;
        continue;
      }
      if (local.uid) {
        counts.identifiedRows++;
        continue;
      }
      assertCalendar(this.user, this.book, this.cal, state);
      const uid = "hd-" + state.calendarId + "-" + local.id + "-" + this.store.uuid();
      const url = this.book.url + uid + ".ics";
      let data;
      try {
        data = eventData("", { ...local, uid });
      } catch {
        counts.invalidRows++;
        continue;
      }
      const row = { url, uid, id: local.id, base: fingerprint(local), etag: "" };
      state.links.push(row);
      this.store.save(state);
      checkEnabled();
      row.etag = await this.dav.write(this.book, url, "*", data);
      this.store.save(state);
      counts.pushed++;
    }
    counts.skipped = counts.remoteUnsupported + counts.editUnsupported + counts.identifiedRows + counts.protectedRows + counts.invalidRows;
    counts.missing = state.pending.length;
    this.store.save(state);
    this.observed = this.localVersion([...byId.values()]);
    return counts;
  }
};
var Contacts = class {
  constructor(book, wire) {
    this.book = book;
    this.cache = /* @__PURE__ */ new Map();
    if (!book.contacts) throw Error("请选择独立的 iCloud 通讯录");
    this.dav = new Dav(wire);
  }
  items() {
    return Array.from(this.cache.values());
  }
  restore(items) {
    const next = /* @__PURE__ */ new Map();
    for (const item of items) {
      if (!item.url.startsWith(this.book.url) || next.has(item.url)) throw Error("通讯录缓存归属不匹配");
      next.set(item.url, item);
    }
    const people = [];
    let skipped = 0;
    for (const item of items) {
      try {
        people.push(parsePerson(item));
      } catch {
        skipped++;
      }
    }
    this.cache = next;
    return { people: people.sort((a, b) => a.name.localeCompare(b.name)), skipped };
  }
  async refresh() {
    const index = await this.dav.index(this.book);
    const need = [...index.keys()].filter((u) => index.get(u) !== this.cache.get(u)?.etag);
    const next = /* @__PURE__ */ new Map();
    const fresh = await this.dav.fetch(this.book, need);
    for (const i of fresh) next.set(i.url, i);
    return this.restore([...index.keys()].map((url) => next.get(url) || this.cache.get(url)));
  }
  async save(person, uuid) {
    const old = this.cache.get(person.url);
    if (person.url && !old || !/^[a-zA-Z0-9-]+$/.test(uuid)) throw Error("请刷新当前通讯录");
    const url = old?.url || this.book.url + uuid + ".vcf";
    const body = personData(old, person, uuid);
    let tag = "";
    try {
      tag = await this.dav.write(this.book, url, old?.etag || "*", body);
    } catch (failure) {
      if (old || this.book.readOnly) throw failure;
      const observed = await this.dav.fetch(this.book, [url]).catch(() => []);
      if (!observed.length || !confirmsCreation(observed[0].body, body)) throw failure;
      tag = observed[0].etag;
    }
    this.cache.delete(url);
    return tag;
  }
  async remove(url, etag) {
    const old = this.cache.get(url);
    if (!old || old.etag !== etag) throw Error("联系人已变化，请刷新");
    await this.dav.write(this.book, url, old.etag, "");
    this.cache.delete(url);
  }
};
export {
  Cache,
  CalendarSync,
  ContactReview,
  Contacts,
  Dav,
  GROUP_TITLE,
  accountKey,
  compactPhone,
  contactName,
  eventData,
  matchesPerson,
  newSnapshot,
  parseEvent,
  parsePerson,
  personData,
  syncGroup,
  titleFor
};
/*! Bundled license information:

xmlchars/xml/1.0/ed5.js:
  (**
   * Character classes and associated utilities for the 5th edition of XML 1.0.
   *
   * @author Louis-Dominique Dubeau
   * @license MIT
   * @copyright Louis-Dominique Dubeau
   *)

xmlchars/xml/1.1/ed2.js:
  (**
   * Character classes and associated utilities for the 2nd edition of XML 1.1.
   *
   * @author Louis-Dominique Dubeau
   * @license MIT
   * @copyright Louis-Dominique Dubeau
   *)

xmlchars/xmlns/1.0/ed3.js:
  (**
   * Character class utilities for XML NS 1.0 edition 3.
   *
   * @author Louis-Dominique Dubeau
   * @license MIT
   * @copyright Louis-Dominique Dubeau
   *)
*/
