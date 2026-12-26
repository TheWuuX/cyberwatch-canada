import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

void main() => runApp(const CyberWatchApp());

const feedEndpoint = 'https://cyberwatch-canada-web-git-main-the-wuu-x.vercel.app/api/feed';

class CyberWatchApp extends StatelessWidget {
  const CyberWatchApp({super.key});

  @override
  Widget build(BuildContext context) {
    const mint = Color(0xFF78E0C1);
    return MaterialApp(
      title: 'CyberWatch Canada',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        brightness: Brightness.dark,
        scaffoldBackgroundColor: const Color(0xFF080D13),
        colorScheme: ColorScheme.fromSeed(seedColor: mint, brightness: Brightness.dark),
        useMaterial3: true,
      ),
      home: const DashboardPage(),
    );
  }
}

class FeedItem {
  const FeedItem({
    required this.title,
    required this.summary,
    required this.url,
    required this.source,
    required this.category,
    required this.region,
    required this.publishedAt,
  });

  final String title;
  final String summary;
  final String url;
  final String source;
  final String category;
  final String region;
  final String publishedAt;

  factory FeedItem.fromJson(Map<String, dynamic> json) => FeedItem(
        title: json['title'] as String? ?? 'Untitled record',
        summary: json['summary'] as String? ?? '',
        url: json['url'] as String? ?? '',
        source: json['source'] as String? ?? 'Unknown source',
        category: json['category'] as String? ?? 'Report',
        region: json['region'] as String? ?? '',
        publishedAt: json['publishedAt'] as String? ?? '',
      );
}

class DashboardPage extends StatefulWidget {
  const DashboardPage({super.key});

  @override
  State<DashboardPage> createState() => _DashboardPageState();
}

class _DashboardPageState extends State<DashboardPage> {
  static const mint = Color(0xFF78E0C1);
  List<FeedItem> items = [];
  bool loading = true;
  bool french = false;
  String status = 'Connecting to official sources…';
  String filter = 'all';
  Map<String, dynamic> sourceHealth = {};

  String get language => french ? 'fr' : 'en';

  String tr(String en, String fr) => french ? fr : en;

  @override
  void initState() {
    super.initState();
    loadFeed();
  }

  Future<void> loadFeed() async {
    setState(() => loading = true);
    try {
      final response = await http
          .get(Uri.parse('$feedEndpoint?lang=$language'))
          .timeout(const Duration(seconds: 25));
      if (response.statusCode != 200) {
        throw Exception('Feed returned ${response.statusCode}');
      }
      final data = jsonDecode(response.body) as Map<String, dynamic>;
      final records = (data['items'] as List<dynamic>? ?? [])
          .whereType<Map<String, dynamic>>()
          .map(FeedItem.fromJson)
          .toList();
      if (!mounted) return;
      setState(() {
        items = records;
        sourceHealth = Map<String, dynamic>.from(data['sourceHealth'] as Map? ?? {});
        status = data['status'] == 'live'
            ? tr('Official sources online', 'Sources officielles en ligne')
            : tr('Partial source availability', 'Disponibilité partielle des sources');
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        status = tr('Unable to reach live sources', 'Impossible de joindre les sources');
      });
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  List<FeedItem> get visibleItems => items.where((item) {
        if (filter == 'canada') return item.region == 'Canada';
        if (filter == 'vulnerabilities') {
          return item.category == 'Known exploited vulnerability';
        }
        return true;
      }).toList();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('CYBERWATCH CANADA',
            style: TextStyle(fontWeight: FontWeight.bold, letterSpacing: 1.1)),
        actions: [
          TextButton(
            onPressed: () {
              setState(() => french = !french);
              loadFeed();
            },
            child: Text(french ? 'EN' : 'FR',
                style: const TextStyle(color: mint, fontWeight: FontWeight.bold)),
          ),
          IconButton(
            tooltip: tr('Refresh', 'Actualiser'),
            onPressed: loading ? null : loadFeed,
            icon: const Icon(Icons.refresh, color: mint),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: loadFeed,
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            const SizedBox(height: 22),
            const Text('CANADIAN CYBER THREAT INTELLIGENCE',
                style: TextStyle(color: mint, fontSize: 11, letterSpacing: 1.1)),
            const SizedBox(height: 18),
            Text(
              tr('See the threat.\nUnderstand the risk.',
                  'Voir la menace.\nComprendre le risque.'),
              style: const TextStyle(fontSize: 34, height: 1.08, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 14),
            Text(
              tr('Publicly reported cyber incidents, vulnerabilities, and security advisories affecting Canada.',
                  'Incidents cyber publics, vulnérabilités et avis de sécurité touchant le Canada.'),
              style: const TextStyle(color: Colors.white70, height: 1.6),
            ),
            const SizedBox(height: 22),
            Card(
              color: const Color(0xFF101923),
              child: Padding(
                padding: const EdgeInsets.all(18),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  const Text('SOURCE STATUS',
                      style: TextStyle(color: mint, fontSize: 10, letterSpacing: 1)),
                  const SizedBox(height: 9),
                  Text(status, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 7),
                  Text(
                    '${sourceHealth.values.where((value) => value == 'online').length}/${sourceHealth.length} ${tr('sources online', 'sources en ligne')} · ${items.length} ${tr('records', 'dossiers')}',
                    style: const TextStyle(color: Colors.white60, fontSize: 12),
                  ),
                ]),
              ),
            ),
            const SizedBox(height: 25),
            Text(tr('THREAT FEED', 'FIL DES MENACES'),
                style: const TextStyle(color: mint, fontSize: 11, letterSpacing: 1)),
            const SizedBox(height: 12),
            Wrap(spacing: 8, children: [
              _filterChip('all', tr('All', 'Tous')),
              _filterChip('canada', 'Canada'),
              _filterChip('vulnerabilities', tr('Exploited vulnerabilities', 'Vulnérabilités exploitées')),
            ]),
            const SizedBox(height: 14),
            if (loading && items.isEmpty)
              const Padding(
                padding: EdgeInsets.all(30),
                child: Center(child: CircularProgressIndicator(color: mint)),
              )
            else if (visibleItems.isEmpty)
              Card(
                color: const Color(0xFF101923),
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Text(tr('No records returned by connected sources. This does not mean there are no threats.',
                      'Aucun dossier retourné par les sources connectées. Cela ne signifie pas qu’il n’y a aucune menace.'),
                      style: const TextStyle(color: Colors.white70, height: 1.5)),
                ),
              )
            else
              for (final item in visibleItems.take(100)) _recordCard(item),
            const SizedBox(height: 25),
            const Divider(color: Color(0xFF243342)),
            const SizedBox(height: 12),
            Text(
              tr('Verified-only publication: official source records are shown as advisories or vulnerabilities, not automatically as confirmed Canadian incidents. Unverified claims are excluded.',
                  'Publication réservée aux sources vérifiées : les avis et vulnérabilités ne sont pas automatiquement présentés comme des incidents confirmés au Canada. Les affirmations non vérifiées sont exclues.'),
              style: const TextStyle(color: Colors.white54, fontSize: 12, height: 1.6),
            ),
          ],
        ),
      ),
    );
  }

  Widget _filterChip(String value, String label) => ChoiceChip(
        label: Text(label),
        selected: filter == value,
        onSelected: (_) => setState(() => filter = value),
        selectedColor: const Color(0xFF19372F),
        labelStyle: TextStyle(color: filter == value ? mint : Colors.white70, fontSize: 11),
      );

  Widget _recordCard(FeedItem item) => Card(
        color: const Color(0xFF101923),
        margin: const EdgeInsets.only(bottom: 10),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(
              item.category == 'Canadian advisory'
                  ? tr('CANADIAN ADVISORY', 'AVIS CANADIEN')
                  : tr('KNOWN EXPLOITED VULNERABILITY', 'VULNÉRABILITÉ EXPLOITÉE CONNUE'),
              style: const TextStyle(color: mint, fontSize: 9, letterSpacing: .7),
            ),
            const SizedBox(height: 10),
            Text(item.title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            if (item.summary.isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(item.summary, style: const TextStyle(color: Colors.white70, height: 1.5, fontSize: 12)),
            ],
            const SizedBox(height: 12),
            Text('${item.source} · ${item.region}',
                style: const TextStyle(color: Colors.white54, fontSize: 10)),
            if (item.url.isNotEmpty)
              Align(
                alignment: Alignment.centerRight,
                child: TextButton(
                  onPressed: () => ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: SelectableText(item.url)),
                  ),
                  child: Text(tr('SOURCE LINK', 'LIEN SOURCE'),
                      style: const TextStyle(color: mint, fontSize: 10)),
                ),
              ),
          ]),
        ),
      );
}
