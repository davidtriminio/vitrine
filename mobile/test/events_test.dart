import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vitrine_admin/core/theme/app_theme.dart';
import 'package:vitrine_admin/core/theme/app_tokens.dart';
import 'package:vitrine_admin/core/util/slugify.dart';
import 'package:vitrine_admin/features/events/domain/catalog_event.dart';
import 'package:vitrine_admin/features/events/infrastructure/event_repository.dart';
import 'package:vitrine_admin/shared/widgets/picker_field.dart';

void main() {
  test('event DTO round trip keeps categories and products', () {
    final event = eventFromDto({
      'id': 'e1',
      'name': 'Graduaciones',
      'slug': 'graduaciones',
      'description': null,
      'coverImageUrl': null,
      'isActive': true,
      'showOnHome': true,
      'categoryIds': ['c1'],
      'productIds': ['p1', 'p2'],
      'productCount': 3,
    });

    expect(event.description, '');
    expect(event.categoryIds, ['c1']);
    expect(event.productCount, 3);
    expect(event.showOnHome, isTrue);

    final dto = eventDraftToDto(EventDraft(
      name: event.name,
      slug: event.slug,
      description: event.description,
      coverImageUrl: event.coverImageUrl,
      isActive: event.isActive,
      showOnHome: event.showOnHome,
      categoryIds: event.categoryIds,
      productIds: event.productIds,
    ));
    expect(dto['showOnHome'], true);
    expect(dto['categoryIds'], ['c1']);
    expect(dto['productIds'], ['p1', 'p2']);
    expect(dto['slug'], 'graduaciones');
  });

  test('slugify removes accents and symbols; isValidSlug matches the API rule', () {
    expect(slugify('San Valentín'), 'san-valentin');
    expect(slugify('  ¡Día de la madre!  '), 'dia-de-la-madre');
    expect(slugify('***'), '');
    expect(isValidSlug('flores-amarillas'), isTrue);
    expect(isValidSlug('Con Espacios'), isFalse);
    expect(isValidSlug(''), isFalse);
  });

  Widget host(Widget child) => MaterialApp(
        theme: buildTheme(AppTokens.base),
        home: Scaffold(body: SingleChildScrollView(child: child)),
      );

  List<PickerOption> options(int n) =>
      [for (var i = 0; i < n; i++) PickerOption(id: 'id$i', label: 'Opción $i')];

  PickerField field(int n, Set<String> selected, {void Function(PickerOption)? onToggle}) =>
      PickerField(
        title: 'Cats',
        selectedIds: selected,
        labels: {for (final o in options(n)) o.id: o.label},
        preview: options(n),
        total: n,
        loader: (query, page) async => PickerPage(items: options(n), hasMore: false),
        onToggle: onToggle ?? (_) {},
      );

  testWidgets('with 5 or fewer options all show inline and there is no "Ver más"',
      (tester) async {
    await tester.pumpWidget(host(field(5, {})));

    expect(find.byType(FilterChip), findsNWidgets(5));
    expect(find.text('Ver más'), findsNothing);
  });

  testWidgets('with more than 5 options it shows 5, "Ver más (N)" and opens the sheet',
      (tester) async {
    await tester.pumpWidget(host(field(8, {})));

    expect(find.byType(FilterChip), findsNWidgets(5));
    expect(find.text('Ver más (3)'), findsOneWidget);

    await tester.tap(find.text('Ver más (3)'));
    await tester.pumpAndSettle();

    // The list is lazy, so only the rows that fit on screen are built.
    expect(find.byType(CheckboxListTile), findsAtLeastNWidgets(5));
    expect(find.text('Listo'), findsOneWidget);
  });

  testWidgets('chosen options beyond the first 5 stay visible inline', (tester) async {
    await tester.pumpWidget(host(field(8, {'id7'})));

    expect(find.byType(FilterChip), findsNWidgets(6));
    expect(find.text('Opción 7'), findsOneWidget);
  });

  testWidgets('tapping an inline pill calls onToggle with that option', (tester) async {
    final toggled = <String>[];
    await tester.pumpWidget(host(field(3, {}, onToggle: (o) => toggled.add(o.id))));

    await tester.tap(find.text('Opción 1'));

    expect(toggled, ['id1']);
  });
}
