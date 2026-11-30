/// Normalized application error (ProblemDetails or transport failure).
class AppError implements Exception {
  const AppError(this.message, {this.status, this.code, this.fieldErrors = const {}});

  final String message;
  final int? status;

  /// Stable backend code (e.g. `password.weak`) used to show a localized message.
  final String? code;
  final Map<String, List<String>> fieldErrors;

  bool get isUnauthorized => status == 401;

  @override
  String toString() => message;
}
