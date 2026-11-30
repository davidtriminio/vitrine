import 'package:flutter/foundation.dart';

import '../../../core/errors/app_error.dart';
import '../domain/catalog_event.dart';
import '../infrastructure/event_repository.dart';

class EventsStore extends ChangeNotifier {
  EventsStore(this._repo);

  final EventRepository _repo;

  List<CatalogEvent> _items = const [];
  bool _loading = false;
  AppError? _error;

  List<CatalogEvent> get items => _items;
  bool get loading => _loading;
  AppError? get error => _error;

  Future<void> load() async {
    _loading = true;
    _error = null;
    notifyListeners();
    try {
      _items = await _repo.list();
    } on AppError catch (e) {
      _error = e;
    } finally {
      _loading = false;
      notifyListeners();
    }
  }

  /// Creates the event when [id] is null, otherwise updates it.
  Future<void> save({String? id, required EventDraft draft}) async {
    if (id == null) {
      await _repo.create(draft);
    } else {
      await _repo.update(id, draft);
    }
    await load();
  }

  Future<void> remove(String id) async {
    await _repo.delete(id);
    await load();
  }
}
