using System.Text.Json;
using System.Text.Encodings.Web;
using WiseOwl.Casc.Diablo4;

// Usage: extractor <raw dir> <out dir>. Parses the bundles written by casc_static.py.
var toc = CoreToc.Parse(File.ReadAllBytes(Path.Combine(args[0], "base_CoreTOC.dat")));
Directory.CreateDirectory(args[1]);
var opt = new JsonSerializerOptions { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };
foreach (var locale in new[] { "enUS", "trTR" })
{
    var bytes = File.ReadAllBytes(Path.Combine(args[0], $"base_StringList-Text-{locale}.dat"));
    var cat = StringListCatalog.Parse(bytes, locale, id => toc.TryGetName(SnoGroup.StringList, id, out var n) ? n : null);
    var dump = cat.Tables.Select(t => new { sno = t.Value.Sno, name = t.Value.Name, entries = t.Value.Entries });
    File.WriteAllText(Path.Combine(args[1], locale + ".json"), JsonSerializer.Serialize(dump, opt));
    Console.WriteLine($"{locale}: {cat.TableCount} tables");
}
