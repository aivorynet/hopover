using System;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Principal;
using System.Windows;
using System.Windows.Markup;

namespace Hopover.App
{
    static class Win32
    {
        [DllImport("dwmapi.dll")]
        static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int value, int size);

        public static bool IsAdmin()
        {
            using (var id = WindowsIdentity.GetCurrent())
                return new WindowsPrincipal(id).IsInRole(WindowsBuiltInRole.Administrator);
        }

        /// <summary>Windows 11: rounded corners, dark frame. Older Windows ignores the calls.</summary>
        public static void StyleWindow(IntPtr hwnd)
        {
            int dark = 0, round = 1, caption = 0x00DDDCDC, border = 0x00131211;
            DwmSetWindowAttribute(hwnd, 20, ref dark, 4);     // DWMWA_USE_IMMERSIVE_DARK_MODE
            DwmSetWindowAttribute(hwnd, 33, ref round, 4);    // DWMWA_WINDOW_CORNER_PREFERENCE
            DwmSetWindowAttribute(hwnd, 34, ref border, 4);   // DWMWA_BORDER_COLOR
            DwmSetWindowAttribute(hwnd, 35, ref caption, 4);  // DWMWA_CAPTION_COLOR
        }

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode)]
        static extern int GetCurrentPackageFullName(ref int length, System.Text.StringBuilder name);

        /// <summary>True when this process runs with a package identity (the Store MSIX).</summary>
        public static bool IsPackaged()
        {
            try { int len = 0; return GetCurrentPackageFullName(ref len, null) != 15700; }   // APPMODEL_ERROR_NO_PACKAGE
            catch (EntryPointNotFoundException) { return false; }
        }

        /// <summary>True for the Store version. It runs as a copy in the package's LocalCache, without a package identity
        /// (see Program.Startup), so the path tells it.</summary>
        public static bool IsStoreCopy()
        {
            string packages = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Packages") + "\\";
            return IsPackaged() || System.Reflection.Assembly.GetExecutingAssembly().Location.StartsWith(packages, StringComparison.OrdinalIgnoreCase);
        }

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode)]
        static extern int GetCurrentPackageFamilyName(ref int length, System.Text.StringBuilder name);

        /// <summary>The package's own data folder (%LOCALAPPDATA%\Packages\&lt;family&gt;\LocalCache), or null.
        /// Without unvirtualizedResources the package's writes to %LOCALAPPDATA%\Hopover land in a private
        /// redirect; this folder is the same real path for the package and for processes outside it.</summary>
        public static string PackageLocalCache()
        {
            try
            {
                int len = 0;
                if (GetCurrentPackageFamilyName(ref len, null) != 122) return null;   // ERROR_INSUFFICIENT_BUFFER
                var sb = new System.Text.StringBuilder(len);
                if (GetCurrentPackageFamilyName(ref len, sb) != 0) return null;
                return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                                    "Packages", sb.ToString(), "LocalCache");
            }
            catch (EntryPointNotFoundException) { return null; }
        }

        /// <summary>9600 = Windows 8.1, 10240 to 19045 = Windows 10, 22000 and up = Windows 11. int.MaxValue when unreadable.</summary>
        public static int WindowsBuild()
        {
            var v = Microsoft.Win32.Registry.GetValue(@"HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows NT\CurrentVersion", "CurrentBuild", null) as string;
            return int.TryParse(v, out int n) ? n : int.MaxValue;
        }

        public static bool IsLocalFixedPath(string path)
        {
            try
            {
                if (path.StartsWith(@"\\")) return false;
                return new DriveInfo(Path.GetPathRoot(path)).DriveType == DriveType.Fixed;
            }
            catch { return false; }
        }
    }

    static class Res
    {
        static string fontDir;

        public static T Load<T>(string name) where T : class
        {
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream("ui/" + name))
            {
                if (name != "Theme.xaml") return (T)XamlReader.Load(s);
                // Theme.xaml names its fonts by folder; the folder is known only at run time.
                if (fontDir == null) fontDir = Fonts.Install();
                string xaml = new StreamReader(s, System.Text.Encoding.UTF8).ReadToEnd().Replace("@FONTDIR@", fontDir);
                return (T)XamlReader.Parse(xaml);
            }
        }
    }
}
