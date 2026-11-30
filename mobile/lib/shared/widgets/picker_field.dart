import 'dart:async';

import 'package:flutter/material.dart';

import '../../core/i18n/translator.dart';
import '../../core/theme/app_tokens.dart';
import 'common.dart';

/// Up to this many options show inline; more than this adds a "Ver más" sheet.
const int pickerInlineLimit = 5;

class PickerOption {
  const PickerOption({required this.id, required this.label, this.imageUrl});

  final String id;
  final String label;

  /// Null means "no thumbnail column" (e.g. categories).
  final String? imageUrl;
}

class PickerPage {
  const PickerPage({required this.items, required this.hasMore});

  final List<PickerOption> items;
  final bool hasMore;
}

/// Loads one page of options for the sheet (`query` empty means no filter).
typedef PickerLoader = Future<PickerPage> Function(String query, int page);

/// Multi-select that keeps forms short. With up to 5 options they all show inline as
/// toggleable pills; with more, the first 5 (plus anything already chosen) show inline and a
/// "Ver más" pill opens a sheet with the full list (search, load more, "Listo").
class PickerField extends StatefulWidget {
  const PickerField({
    super.key,
    required this.title,
    required this.selectedIds,
    required this.labels,
    required this.preview,
    required this.total,
    required this.loader,
    required this.onToggle,
    this.searchable = false,
  });

  final String title;

  /// Chosen ids and the known label of each (so chips survive paging/searching).
  final Set<String> selectedIds;
  final Map<String, String> labels;

  /// Options shown inline (first page, no filter).
  final List<PickerOption> preview;

  /// Total options available (decides whether "Ver más" is needed).
  final int total;
  final PickerLoader loader;
  final void Function(PickerOption option) onToggle;
  final bool searchable;

  @override
  State<PickerField> createState() => _PickerFieldState();
}

class _PickerFieldState extends State<PickerField> {
  bool get _hasMore => widget.total > pickerInlineLimit;

  List<PickerOption> get _inline {
    final base = widget.preview.take(pickerInlineLimit).toList();
    if (!_hasMore) return base;
    final shown = base.map((o) => o.id).toSet();
    final extra = [
      for (final id in widget.selectedIds)
        if (!shown.contains(id)) PickerOption(id: id, label: widget.labels[id] ?? '…'),
    ];
    return [...base, ...extra];
  }

  Future<void> _openSheet() async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (ctx) => _PickerSheet(
        title: widget.title,
        initialSelected: widget.selectedIds,
        loader: widget.loader,
        searchable: widget.searchable,
        onToggle: (option) {
          widget.onToggle(option);
        },
      ),
    );
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final inline = _inline;
    final hidden = (widget.total - inline.length).clamp(0, widget.total);
    return Wrap(
      spacing: 8,
      runSpacing: 4,
      children: [
        for (final option in inline)
          FilterChip(
            shape: const StadiumBorder(),
            label: Text(option.label),
            selected: widget.selectedIds.contains(option.id),
            onSelected: (_) {
              widget.onToggle(option);
              setState(() {});
            },
          ),
        if (_hasMore)
          ActionChip(
            shape: StadiumBorder(side: BorderSide(color: context.tokens.fgMuted)),
            label: Text(hidden > 0 ? '${tr('picker.more')} ($hidden)' : tr('picker.more')),
            onPressed: _openSheet,
          ),
        if (inline.isEmpty && !_hasMore)
          Text(tr('picker.empty'), style: TextStyle(color: context.tokens.fgMuted)),
      ],
    );
  }
}

class _PickerSheet extends StatefulWidget {
  const _PickerSheet({
    required this.title,
    required this.initialSelected,
    required this.loader,
    required this.onToggle,
    required this.searchable,
  });

  final String title;
  final Set<String> initialSelected;
  final PickerLoader loader;
  final void Function(PickerOption option) onToggle;
  final bool searchable;

  @override
  State<_PickerSheet> createState() => _PickerSheetState();
}

class _PickerSheetState extends State<_PickerSheet> {
  late final Set<String> _selected = {...widget.initialSelected};
  final _search = TextEditingController();
  Timer? _debounce;
  List<PickerOption> _items = const [];
  int _page = 0;
  bool _hasMore = false;
  bool _loading = false;
  String _query = '';

  @override
  void initState() {
    super.initState();
    _load(reset: true);
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _search.dispose();
    super.dispose();
  }

  Future<void> _load({bool reset = false}) async {
    if (_loading) return;
    final query = _query;
    final page = reset ? 1 : _page + 1;
    setState(() => _loading = true);
    try {
      final result = await widget.loader(query, page);
      if (!mounted || query != _query) return;
      setState(() {
        _items = reset ? result.items : [..._items, ...result.items];
        _page = page;
        _hasMore = result.hasMore;
      });
    } catch (_) {
      // Keep what is already shown; the admin can retry by searching again.
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _onSearch(String text) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 350), () {
      _query = text.trim();
      _load(reset: true);
    });
  }

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    final height = MediaQuery.of(context).size.height * 0.75;
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: SizedBox(
        height: height,
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Text(
                widget.title.toUpperCase(),
                style: Theme.of(context).textTheme.titleMedium?.copyWith(letterSpacing: 2),
              ),
            ),
            if (widget.searchable)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                child: TextField(
                  controller: _search,
                  onChanged: _onSearch,
                  decoration: InputDecoration(
                    hintText: tr('common.search'),
                    prefixIcon: const Icon(Icons.search),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(28)),
                  ),
                ),
              ),
            const SizedBox(height: 8),
            Expanded(
              child: _items.isEmpty && !_loading
                  ? Center(
                      child: Text(tr('picker.empty'), style: TextStyle(color: t.fgMuted)),
                    )
                  : ListView(
                      children: [
                        for (final option in _items)
                          CheckboxListTile(
                            value: _selected.contains(option.id),
                            controlAffinity: ListTileControlAffinity.leading,
                            title: Text(option.label),
                            secondary: option.imageUrl == null
                                ? null
                                : ImageThumb(url: option.imageUrl, size: 40),
                            onChanged: (_) {
                              widget.onToggle(option);
                              setState(() {
                                if (!_selected.add(option.id)) _selected.remove(option.id);
                              });
                            },
                          ),
                        if (_loading)
                          const Padding(
                            padding: EdgeInsets.all(16),
                            child: Center(child: CircularProgressIndicator()),
                          )
                        else if (_hasMore)
                          TextButton(
                            onPressed: () => _load(),
                            child: Text(tr('picker.loadMore')),
                          ),
                      ],
                    ),
            ),
            SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
                child: Row(
                  children: [
                    Text(
                      '${_selected.length} ${tr('picker.selected')}',
                      style: TextStyle(color: t.fgMuted),
                    ),
                    const Spacer(),
                    FilledButton(
                      style: FilledButton.styleFrom(shape: const StadiumBorder()),
                      onPressed: () => Navigator.of(context).pop(),
                      child: Text(tr('picker.done')),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
