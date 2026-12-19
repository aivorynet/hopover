using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Threading;

namespace Hopover.App
{
    /// <summary>
    /// Runs hopover.ps1 as a hidden child. Lines that start with ## are events
    /// ("##STEP files start"); every other line is log text. Callbacks run on the UI thread.
    /// </summary>
    public class EngineRun
    {
        readonly Dispatcher ui;
        Process proc;

        public Action<string, string> OnEvent;
        public Action<string> OnLine;
        public Action<int> OnExit;
        /// <summary>The engine could not run because something removed or blocked its files (antivirus). Called after OnExit.</summary>
        public Action<string> OnBlocked;

        public EngineRun(Dispatcher ui) { this.ui = ui; }

        public bool Running
        {
            get { try { return proc != null && !proc.HasExited; } catch (InvalidOperationException) { return false; } }
        }

        public void Start(string engineDir, IEnumerable<string> args, IDictionary<string, string> env = null)
        {
            // A virus scanner can remove a script while Hopover is open: put it back, and say so when it does not stay.
            string gone = EngineFiles.Repair(engineDir);
            if (gone != null) { proc = null; ui.BeginInvoke(new Action(() => Blocked(gone, 1))); return; }
            string ps = Path.Combine(Environment.SystemDirectory, @"WindowsPowerShell\v1.0\powershell.exe");
            var psi = new ProcessStartInfo(ps)
            {
                Arguments = "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File " +
                            Quote(Path.Combine(engineDir, "hopover.ps1")) + " " + string.Join(" ", args.Select(Quote)),
                UseShellExecute = false,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                CreateNoWindow = true,
                StandardOutputEncoding = Encoding.UTF8,
                StandardErrorEncoding = Encoding.UTF8,
                WorkingDirectory = engineDir,
            };
            // The engine must fail instead of prompting: nobody can answer a hidden console.
            psi.EnvironmentVariables["HOPOVER_GUI"] = "1";
            if (env != null) foreach (var kv in env) if (kv.Value != null) psi.EnvironmentVariables[kv.Key] = kv.Value;

            Launch(psi, engineDir);
        }

        void Blocked(string file, int code)
        {
            OnLine?.Invoke("! " + file + " is missing or blocked: an antivirus program probably stopped it.");
            OnExit?.Invoke(code);
            if (!Running) OnBlocked?.Invoke(file);   // OnExit can start the next step, and that one reports for itself
        }

        /// <summary>Runs Hopover.exe itself with a headless verb (for example "--link serve"). Same event and line handling.</summary>
        public void StartExe(string exe, IEnumerable<string> args, IDictionary<string, string> env = null)
        {
            var psi = new ProcessStartInfo(exe)
            {
                Arguments = string.Join(" ", args.Select(Quote)),
                UseShellExecute = false,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                CreateNoWindow = true,
                StandardOutputEncoding = Encoding.UTF8,
                StandardErrorEncoding = Encoding.UTF8,
            };
            if (env != null) foreach (var kv in env) if (kv.Value != null) psi.EnvironmentVariables[kv.Key] = kv.Value;
            Launch(psi);
        }

        void Launch(ProcessStartInfo psi, string engineDir = null)
        {
            bool refused = false;
            proc = new Process { StartInfo = psi };
            proc.OutputDataReceived += (s, e) => { if (e.Data != null) ui.BeginInvoke(new Action(() => Handle(e.Data))); };
            proc.ErrorDataReceived += (s, e) => { if (!string.IsNullOrWhiteSpace(e.Data)) ui.BeginInvoke(new Action(() => OnLine?.Invoke("! " + e.Data)));
                // The error id of a script that the scanner refuses to run; it is the same in every Windows language.
                if (e.Data != null && e.Data.Contains("ScriptContainedMaliciousContent")) refused = true; };
            proc.Start();
            proc.BeginOutputReadLine();
            proc.BeginErrorReadLine();
            var p = proc;
            Task.Run(() =>
            {
                // WaitForExit() without a timeout also waits for the end of the pipes, and a program that an
                // installer left running (Docker Desktop, Ollama, ...) holds them open for hours.
                while (!p.WaitForExit(1000)) { }
                Task.Run(() => p.WaitForExit()).Wait(3000);    // the last output lines, a moment at most
                int code = p.ExitCode;
                string gone = code == 0 || engineDir == null ? null : refused ? "hopover.ps1" : EngineFiles.Missing(engineDir).FirstOrDefault();
                ui.BeginInvoke(new Action(() => { if (gone != null) Blocked(gone, code); else OnExit?.Invoke(code); }));
            });
        }

        void Handle(string line)
        {
            if (line.StartsWith("##"))
            {
                int sp = line.IndexOf(' ');
                string kind = sp < 0 ? line.Substring(2) : line.Substring(2, sp - 2);
                string data = sp < 0 ? "" : line.Substring(sp + 1);
                OnEvent?.Invoke(kind, data);
            }
            else if (line.Trim().Length > 0) OnLine?.Invoke(line);
        }

        /// <summary>Stops the engine and its children (robocopy, winget, wsl).</summary>
        public void Kill()
        {
            if (!Running) return;
            try
            {
                using (var k = Process.Start(new ProcessStartInfo("taskkill.exe", "/PID " + proc.Id + " /T /F") { CreateNoWindow = true, UseShellExecute = false }))
                    k?.WaitForExit(5000);
            }
            catch { }
        }

        /// <summary>One command-line argument, quoted by the Windows rules (CommandLineToArgvW).</summary>
        public static string Quote(string a)
        {
            if (a.Length > 0 && a.IndexOfAny(new[] { ' ', '\t', '"' }) < 0) return a;
            var sb = new StringBuilder("\"");
            int slashes = 0;
            foreach (char c in a)
            {
                if (c == '\\') { slashes++; continue; }
                // Backslashes before a quote are doubled, and the quote itself escaped.
                if (c == '"') { sb.Append('\\', slashes * 2 + 1).Append('"'); slashes = 0; continue; }
                sb.Append('\\', slashes).Append(c);
                slashes = 0;
            }
            // Backslashes at the end are doubled, or they would escape the closing quote.
            sb.Append('\\', slashes * 2).Append('"');
            return sb.ToString();
        }
    }

    /// <summary>The PowerShell engine ships inside Hopover.exe and unpacks once per build.</summary>
    public static class EngineFiles
    {
        public static string Extract(string exePath)
        {
            var asm = Assembly.GetExecutingAssembly();
            string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                                      "Hopover", "engine", asm.ManifestModule.ModuleVersionId.ToString("N").Substring(0, 12));
            string marker = Path.Combine(dir, ".complete");
            if (!File.Exists(marker))
            {
                foreach (string name in Names()) Unpack(dir, name);
                File.WriteAllText(marker, DateTime.Now.ToString("s"));
            }
            else Repair(dir);   // the marker alone is not enough: a virus scanner can remove a script later
            // An include.json next to Hopover.exe overrides what moves.
            string custom = Path.Combine(Path.GetDirectoryName(exePath) ?? "", "include.json");
            if (File.Exists(custom)) File.Copy(custom, Path.Combine(dir, "config", "include.json"), true);
            return dir;
        }

        static List<string> Names()
        {
            return Assembly.GetExecutingAssembly().GetManifestResourceNames().Where(n => n.StartsWith("engine/")).Select(n => n.Substring(7)).ToList();
        }

        static void Unpack(string dir, string name)
        {
            string target = Path.Combine(dir, name.Replace('/', '\\'));
            Directory.CreateDirectory(Path.GetDirectoryName(target));
            using (var src = Assembly.GetExecutingAssembly().GetManifestResourceStream("engine/" + name))
            using (var dst = File.Create(target))
                src.CopyTo(dst);
        }

        /// <summary>The engine files that should be in this folder and are not.</summary>
        public static List<string> Missing(string dir)
        {
            return Names().Where(n => !File.Exists(Path.Combine(dir, n.Replace('/', '\\')))).ToList();
        }

        /// <summary>Unpacks only the missing files again. Returns the first file that does not stay, or null when all are there.</summary>
        public static string Repair(string dir)
        {
            var gone = Missing(dir);
            if (gone.Count == 0) return null;
            foreach (string name in gone)
            {
                try { Unpack(dir, name); }
                catch (IOException) { return name; }                   // "the file contains a virus" arrives as an IOException
                catch (UnauthorizedAccessException) { return name; }
            }
            return Missing(dir).FirstOrDefault();
        }
    }
}
