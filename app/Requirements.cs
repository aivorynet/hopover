using System;
using System.Diagnostics;
using System.Windows;
using Microsoft.Win32;

namespace Hopover.App
{
    /// <summary>
    /// Windows 10 and 11 have all of this. Windows 8.1 comes with .NET 4.5.1 and PowerShell 4: both have an update to install by hand.
    /// Windows 8.0 can get neither. Runs on an old .NET Framework, so it uses nothing newer than 4.5.
    /// </summary>
    static class Requirements
    {
        public static bool Met()
        {
            if (Win32.WindowsBuild() < 9600)
            {
                MessageBox.Show("Hopover needs Windows 8.1 or newer on the old PC. Update this PC to Windows 8.1 or 10 first, then start Hopover again.", "Hopover");
                return false;
            }
            if (Win32.WindowsBuild() >= 10240 && Win32.WindowsBuild() < 14393)   // Windows 10 before 1607 takes neither update
            {
                MessageBox.Show("This Windows 10 is too old for Hopover. Install the Windows updates (version 22H2), then start Hopover again.", "Hopover");
                return false;
            }
            // 461808 = .NET Framework 4.7.2.
            object net = Registry.GetValue(@"HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full", "Release", null);
            if (net is int && (int)net < 461808)
                return Offer(".NET Framework 4.8", "https://dotnet.microsoft.com/download/dotnet-framework/net48");
            Version ps;
            string v = Registry.GetValue(@"HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\PowerShell\3\PowerShellEngine", "PowerShellVersion", null) as string;
            if (Version.TryParse(v ?? "", out ps) && ps < new Version(5, 1))
                return Offer("Windows PowerShell 5.1 (Windows Management Framework 5.1)", "https://www.microsoft.com/download/details.aspx?id=54616");
            return true;
        }

        static bool Offer(string what, string url)
        {
            var a = MessageBox.Show("Hopover needs " + what + ", a free update from Microsoft. Install it, restart this PC, then start Hopover again.\n\nOpen the download page now?",
                                    "Hopover", MessageBoxButton.YesNo);
            if (a == MessageBoxResult.Yes) try { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); } catch (Exception) { }
            return false;
        }
    }
}
