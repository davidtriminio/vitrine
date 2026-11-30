import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../core/errors/app_error.dart';
import '../../../core/i18n/translator.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/common.dart';
import '../application/events_store.dart';
import '../domain/catalog_event.dart';
import 'event_form_page.dart';

class EventsPage extends StatelessWidget {
  const EventsPage({super.key});

  void _open(BuildContext context, [CatalogEvent? event]) {
    Navigator.of(context).push<void>(
      MaterialPageRoute(builder: (_) => EventFormPage(event: event)),
    );
  }

  Future<void> _delete(BuildContext context, CatalogEvent event) async {
    final store = context.read<EventsStore>();
    if (!await confirmDelete(context, event.name) || !context.mounted) return;
    try {
      await store.remove(event.id);
      if (context.mounted) showMessage(context, tr('common.deleted'));
    } on AppError catch (e) {
      if (context.mounted) showMessage(context, e.message, isError: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final store = context.watch<EventsStore>();
    return Scaffold(
      appBar: AppBar(title: Text(tr('nav.events'))),
      floatingActionButton: FloatingActionButton(
        tooltip: tr('events.new'),
        onPressed: () => _open(context),
        child: const Icon(Icons.add),
      ),
      body: _body(context, store),
    );
  }

  Widget _body(BuildContext context, EventsStore store) {
    if (store.loading && store.items.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }
    if (store.error != null && store.items.isEmpty) {
      return ErrorView(error: store.error!, onRetry: store.load);
    }
    if (store.items.isEmpty) return const EmptyView();
    final t = context.tokens;
    return RefreshIndicator(
      onRefresh: store.load,
      child: ListView.separated(
        padding: const EdgeInsets.only(bottom: 88),
        itemCount: store.items.length,
        separatorBuilder: (_, _) => const Divider(height: 1),
        itemBuilder: (context, i) {
          final e = store.items[i];
          return ListTile(
            leading: ImageThumb(url: e.coverImageUrl, size: 48),
            title: Text(e.name),
            subtitle: Text(
              '${tr('events.count', params: {'count': '${e.productCount}'})}'
              ' · ${tr(e.isActive ? 'common.active' : 'common.inactive')}',
              style: TextStyle(color: t.fgMuted),
            ),
            trailing: IconButton(
              tooltip: tr('common.delete'),
              icon: Icon(Icons.delete_outline, color: t.danger),
              onPressed: () => _delete(context, e),
            ),
            onTap: () => _open(context, e),
          );
        },
      ),
    );
  }
}
