using System;
using System.IO;
using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Threading;

namespace Hopover.App
{
    /// <summary>
    /// "Hopover.exe --shot DIR" renders the splash and every screen with sample data to PNG files.
    /// A build check: it needs no admin rights, no engine and no second PC.
    /// </summary>
    static class Screenshots
    {
        static readonly string[] AllPages = { "pledge", "welcome", "scan-reading", "scan", "share", "connect", "import", "checkpoint", "done", "done-paid", "pledge-signed", "share-waiting", "connect-noroute", "connect-off", "antivirus" };
        // HOPOVER_SHOT_TRAILER=1: the states of the Store trailer (packaging\trailer), invented sample data, and a
        // <page>.json next to each PNG with the boxes of the named elements (the trailer camera aims at them).
        static readonly string[] TrailerPages = { "welcome", "scan-reading", "scan-all", "scan", "share-open", "connect-0", "connect-1", "connect-2", "connect-3", "connect", "import-8", "import-23", "import-42", "import-61", "import-78", "checkpoint", "done" };
        static readonly bool Trailer = Environment.GetEnvironmentVariable("HOPOVER_SHOT_TRAILER") == "1";
        static string[] Pages => Trailer ? TrailerPages : AllPages;

        public static void Run(Application app, string dir)
        {
            Directory.CreateDirectory(dir);
            Pledge.Sample = true;
            MainController.Neutral = Trailer;
            // The trailer shows English screens: "37.3 GB", not the "37,3 GB" of a German Windows.
            if (Trailer) System.Threading.Thread.CurrentThread.CurrentCulture = System.Globalization.CultureInfo.GetCultureInfo("en-US");
            if (Trailer) { Next(app, dir, 0); return; }
            try
            {
                var splash = new Splash("1.0.0");
                Shoot(splash.Window, Path.Combine(dir, "0-splash.png"), () =>
                {
                    splash.Window.Close();
                    Next(app, dir, 0);
                });
            }
            catch (Exception ex)
            {
                File.WriteAllText(Path.Combine(dir, "error.txt"), ex.ToString());
                app.Shutdown(1);
            }
        }

        static void Next(Application app, string dir, int i)
        {
            if (i >= Pages.Length) { app.Shutdown(0); return; }
            try
            {
                // Sample pledge state: unsigned only on the pledge shot, paid only on the thank-you shot.
                Pledge.Signed = !Pages[i].StartsWith("pledge");
                Pledge.SignedAt = "2026-10-30 09:14";
                Pledge.Paid = Pages[i] == "done-paid";
                var c = new MainController("", "");
                if (Pages[i] != "welcome") c.Demo(Pages[i]);
                var name = Trailer ? Pages[i] : (Pages[i] == "pledge-signed" ? "1b" : (i + 1).ToString()) + "-" + Pages[i];
                Shoot(c.Window, Path.Combine(dir, name + ".png"), () =>
                {
                    c.Window.Close();
                    Next(app, dir, i + 1);
                });
            }
            catch (Exception ex)
            {
                File.WriteAllText(Path.Combine(dir, "error.txt"), Pages[i] + ": " + ex);
                app.Shutdown(1);
            }
        }

        static void Shoot(Window w, string file, Action then)
        {
            w.ShowActivated = false;
            w.ShowInTaskbar = false;
            w.WindowStartupLocation = WindowStartupLocation.Manual;
            w.Left = -20000;
            w.Top = 0;
            w.Show();
            // Wait for the page fade-in and the splash animation to settle.
            var t = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(900) };
            t.Tick += (s, e) =>
            {
                t.Stop();
                // The window itself, not its content: a margin on the content would crop the image.
                var root = (FrameworkElement)w;
                // HOPOVER_SHOT_SCALE=1.5 renders at 144 dpi (1920x1200 for Store screenshots).
                double sc;
                if (!double.TryParse(Environment.GetEnvironmentVariable("HOPOVER_SHOT_SCALE"), System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out sc) || sc <= 0) sc = 1;
                var bmp = new RenderTargetBitmap((int)Math.Ceiling(root.ActualWidth * sc), (int)Math.Ceiling(root.ActualHeight * sc), 96 * sc, 96 * sc, PixelFormats.Pbgra32);
                var bg = new DrawingVisual();
                using (var dc = bg.RenderOpen())
                {
                    if (w.Background is SolidColorBrush b && b.Color.A > 0) dc.DrawRectangle(b, null, new Rect(0, 0, root.ActualWidth, root.ActualHeight));
                }
                bmp.Render(bg);
                bmp.Render(root);
                var enc = new PngBitmapEncoder();
                enc.Frames.Add(BitmapFrame.Create(bmp));
                using (var f = File.Create(file)) enc.Save(f);
                if (Trailer) File.WriteAllText(Path.ChangeExtension(file, ".json"), Boxes(root));
                then();
            };
            t.Start();
        }

        /// <summary>{"Name": [[x, y, w, h], ...]} in window DIPs for every visible named element (a template repeats names).</summary>
        static string Boxes(FrameworkElement root)
        {
            var map = new System.Collections.Generic.SortedDictionary<string, System.Collections.Generic.List<string>>();
            var inv = System.Globalization.CultureInfo.InvariantCulture;
            Action<DependencyObject> walk = null;
            walk = d =>
            {
                var fe = d as FrameworkElement;
                if (fe != null && !fe.IsVisible) return;
                if (fe != null && !string.IsNullOrEmpty(fe.Name) && fe.ActualWidth > 0 && fe.ActualHeight > 0)
                {
                    try
                    {
                        var r = fe.TransformToAncestor(root).TransformBounds(new Rect(0, 0, fe.ActualWidth, fe.ActualHeight));
                        if (r.Right > 0 && r.Bottom > 0 && r.Left < root.ActualWidth && r.Top < root.ActualHeight)
                        {
                            if (!map.ContainsKey(fe.Name)) map[fe.Name] = new System.Collections.Generic.List<string>();
                            map[fe.Name].Add(string.Format(inv, "[{0:0.#},{1:0.#},{2:0.#},{3:0.#}]", r.X, r.Y, r.Width, r.Height));
                        }
                    }
                    catch (InvalidOperationException) { /* not below the root (popup) */ }
                }
                for (int i = 0; i < VisualTreeHelper.GetChildrenCount(d); i++) walk(VisualTreeHelper.GetChild(d, i));
            };
            walk(root);
            var sb = new System.Text.StringBuilder("{\n");
            sb.Append(string.Format(inv, "  \"_window\": [0,0,{0:0.#},{1:0.#}]", root.ActualWidth, root.ActualHeight));
            foreach (var kv in map) sb.Append(",\n  \"" + kv.Key + "\": [" + string.Join(",", kv.Value) + "]");
            return sb.Append("\n}\n").ToString();
        }
    }
}
