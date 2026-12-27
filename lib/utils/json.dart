// Minimal dependency-free JSON helpers backed by dart:convert.
import 'dart:convert';

class Json {
  Json._();

  static dynamic parse(String s) => jsonDecode(s);

  static dynamic tryParse(String s) {
    try {
      return jsonDecode(s);
    } catch (_) {
      return null;
    }
  }

  static Map<String, dynamic>? obj(dynamic v) {
    if (v is Map<String, dynamic>) return v;
    if (v is Map) return v.map((k, x) => MapEntry(k.toString(), x));
    return null;
  }

  static List<dynamic>? arr(dynamic v) => v is List ? v : null;

  static String stringify(dynamic v, {bool pretty = false}) =>
      pretty ? const JsonEncoder.withIndent('  ').convert(v) : jsonEncode(v);
}
