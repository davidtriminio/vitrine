import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';

import '../../../core/errors/app_error.dart';
import '../../../core/i18n/translator.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../core/util/slugify.dart';
import '../../../shared/widgets/common.dart';
import '../../../shared/widgets/picker_field.dart';
import '../../categories/application/categories_store.dart';
import '../../products/application/products_store.dart';
import '../application/events_store.dart';
import '../domain/catalog_event.dart';

const _previewPageSize = 6;
const _sheetPageSize = 20;

/// Create / edit an event: name, cover, description and what it shows (whole categories
/// and/or individual products, like an offer's targets).
class EventFormPage extends StatefulWidget {
  const EventFormPage({super.key, this.event});

  final CatalogEvent? event;

  @override
  State<EventFormPage> createState() => _EventFormPageState();
}

class _EventFormPageState extends State<EventFormPage> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _name;
  late final TextEditingController _slug;
  late final TextEditingController _description;
  late bool _isActive;
  late bool _showOnHome;
  String? _coverUrl;
  late final Set<String> _categoryIds;
  late final Set<String> _productIds;
  final Map<String, String> _productLabels = {};

  List<PickerOption> _productPreview = const [];
  int _productTotal = 0;

  bool _saving = false;
  bool _uploading = false;
  // Stops deriving the slug from the name once the admin edits it by hand.
  bool _slugTouched = false;

  bool get _isNew => widget.event == null;

  @override
  void initState() {
    super.initState();
    final e = widget.event;
    _name = TextEditingController(text: e?.name ?? '');
    _slug = TextEditingController(text: e?.slug ?? '');
    _description = TextEditingController(text: e?.description ?? '');
    _isActive = e?.isActive ?? true;
    _showOnHome = e?.showOnHome ?? false;
    _coverUrl = e?.coverImageUrl;
    _categoryIds = {...?e?.categoryIds};
    _productIds = {...?e?.productIds};
    _slugTouched = !_isNew;
    _loadProductPreview();
    _resolveSelectedProductNames();
  }

  @override
  void dispose() {
    _name.dispose();
    _slug.dispose();
    _description.dispose();
    super.dispose();
  }

  Future<void> _loadProductPreview() async {
    final repo = context.read<ProductsStore>().repository;
    try {
      final page = await repo.list(page: 1, pageSize: _previewPageSize);
      if (!mounted) return;
      setState(() {
        _productPreview = [for (final p in page.items) _productOption(p.id, p.name, p.firstImage)];
        _productTotal = page.totalItems > 0 ? page.totalItems : page.items.length;
        for (final o in _productPreview) {
          _productLabels[o.id] = o.label;
        }
      });
    } on AppError {
      // The pills stay empty; the admin can still retry by reopening the form.
    }
  }

  /// Names for products chosen earlier (edit mode) that are not in the first page.
  Future<void> _resolveSelectedProductNames() async {
    final repo = context.read<ProductsStore>().repository;
    for (final id in _productIds) {
      try {
        final product = await repo.get(id);
        if (mounted) setState(() => _productLabels[id] = product.name);
      } on AppError {
        // Keep the placeholder label.
      }
    }
  }

  PickerOption _productOption(String id, String name, String? image) =>
      PickerOption(id: id, label: name, imageUrl: image ?? '');

  Future<PickerPage> _loadProducts(String query, int page) async {
    final repo = context.read<ProductsStore>().repository;
    final result = await repo.list(page: page, pageSize: _sheetPageSize, search: query);
    final items = [for (final p in result.items) _productOption(p.id, p.name, p.firstImage)];
    _productLabels.addAll({for (final o in items) o.id: o.label});
    return PickerPage(items: items, hasMore: result.hasMore);
  }

  List<PickerOption> get _categoryOptions => [
        for (final c in context.read<CategoriesStore>().items)
          PickerOption(id: c.id, label: c.name),
      ];

  Future<PickerPage> _loadCategories(String query, int page) async {
    final all = _categoryOptions;
    final text = query.toLowerCase();
    final items = text.isEmpty
        ? all
        : all.where((o) => o.label.toLowerCase().contains(text)).toList();
    return PickerPage(items: items, hasMore: false);
  }

  void _toggle(Set<String> ids, PickerOption option, {Map<String, String>? labels}) {
    setState(() {
      if (!ids.add(option.id)) ids.remove(option.id);
      labels?[option.id] = option.label;
    });
  }

  Future<void> _addCover(ImageSource source) async {
    final repo = context.read<ProductsStore>().repository;
    final picked = await ImagePicker().pickImage(
      source: source,
      maxWidth: 1600,
      imageQuality: 85,
    );
    if (picked == null || !mounted) return;
    setState(() => _uploading = true);
    try {
      final url = await repo.uploadImage(picked.path);
      if (mounted) setState(() => _coverUrl = url);
    } on AppError catch (e) {
      if (mounted) showMessage(context, e.message, isError: true);
    } finally {
      if (mounted) setState(() => _uploading = false);
    }
  }

  void _pickSource() {
    showModalBottomSheet<void>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Wrap(
          children: [
            ListTile(
              leading: const Icon(Icons.photo_camera_outlined),
              title: Text(tr('products.camera')),
              onTap: () {
                Navigator.pop(ctx);
                _addCover(ImageSource.camera);
              },
            ),
            ListTile(
              leading: const Icon(Icons.photo_library_outlined),
              title: Text(tr('products.gallery')),
              onTap: () {
                Navigator.pop(ctx);
                _addCover(ImageSource.gallery);
              },
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    final store = context.read<EventsStore>();
    final navigator = Navigator.of(context);
    final draft = EventDraft(
      name: _name.text.trim(),
      slug: _slug.text.trim(),
      description: _description.text.trim(),
      coverImageUrl: (_coverUrl == null || _coverUrl!.isEmpty) ? null : _coverUrl,
      isActive: _isActive,
      showOnHome: _showOnHome,
      categoryIds: _categoryIds.toList(),
      productIds: _productIds.toList(),
    );

    setState(() => _saving = true);
    try {
      await store.save(id: widget.event?.id, draft: draft);
      navigator.pop();
    } on AppError catch (e) {
      if (mounted) {
        final key = e.code == null ? null : 'events.error.${e.code!.replaceAll('.', '_')}';
        final text = key == null ? e.message : tr(key);
        showMessage(context, text == key ? e.message : text, isError: true);
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.tokens;
    final categories = _categoryOptions;
    return Scaffold(
      appBar: AppBar(title: Text(tr(_isNew ? 'events.new' : 'events.edit'))),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            TextFormField(
              controller: _name,
              decoration: InputDecoration(
                labelText: tr('events.name'),
                hintText: tr('events.nameHint'),
              ),
              validator: requiredValidator,
              onChanged: (value) {
                if (!_slugTouched) _slug.text = slugify(value);
              },
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _slug,
              decoration: InputDecoration(
                labelText: tr('events.slug'),
                helperText: tr('events.slugHint'),
              ),
              onChanged: (_) => _slugTouched = true,
              validator: (v) {
                final value = (v ?? '').trim();
                if (value.isEmpty) return tr('common.required');
                return isValidSlug(value) ? null : tr('events.invalidSlug');
              },
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _description,
              maxLines: 3,
              maxLength: 2000,
              decoration: InputDecoration(labelText: tr('events.description')),
            ),
            const SizedBox(height: 8),
            Text(tr('events.cover'), style: Theme.of(context).textTheme.titleSmall),
            const SizedBox(height: 8),
            Row(
              children: [
                ImageThumb(url: _coverUrl, size: 72),
                const SizedBox(width: 12),
                OutlinedButton.icon(
                  icon: _uploading
                      ? const SizedBox(
                          height: 16,
                          width: 16,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Icon(Icons.add_a_photo_outlined),
                  label: Text(tr(_uploading ? 'products.uploading' : 'products.addImage')),
                  onPressed: _uploading ? null : _pickSource,
                ),
                if (_coverUrl != null && _coverUrl!.isNotEmpty)
                  IconButton(
                    tooltip: tr('events.removeCover'),
                    icon: const Icon(Icons.close),
                    onPressed: () => setState(() => _coverUrl = null),
                  ),
              ],
            ),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(tr('events.isActive')),
              value: _isActive,
              onChanged: (v) => setState(() => _isActive = v),
            ),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(tr('events.showOnHome')),
              subtitle: Text(tr('events.showOnHomeHint')),
              value: _showOnHome,
              onChanged: (v) => setState(() => _showOnHome = v),
            ),
            const SizedBox(height: 8),
            Text(tr('events.target'), style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 12),
            Text(tr('events.categories'), style: Theme.of(context).textTheme.titleSmall),
            const SizedBox(height: 8),
            PickerField(
              title: tr('events.categories'),
              selectedIds: _categoryIds,
              labels: {for (final c in categories) c.id: c.label},
              preview: categories,
              total: categories.length,
              loader: _loadCategories,
              onToggle: (o) => _toggle(_categoryIds, o),
            ),
            const SizedBox(height: 16),
            Text(tr('events.products'), style: Theme.of(context).textTheme.titleSmall),
            const SizedBox(height: 8),
            PickerField(
              title: tr('events.products'),
              selectedIds: _productIds,
              labels: _productLabels,
              preview: _productPreview,
              total: _productTotal,
              loader: _loadProducts,
              searchable: true,
              onToggle: (o) => _toggle(_productIds, o, labels: _productLabels),
            ),
            const SizedBox(height: 8),
            Text(tr('events.targetHint'), style: TextStyle(color: t.fgMuted, fontSize: 12)),
            const SizedBox(height: 20),
            FilledButton(
              onPressed: _saving ? null : _save,
              child: _saving
                  ? const SizedBox(
                      height: 20,
                      width: 20,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : Text(tr('common.save')),
            ),
          ],
        ),
      ),
    );
  }
}
