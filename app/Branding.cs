namespace Hopover.App
{
    /// <summary>
    /// Every value that Paul still has to supply, in one place.
    /// TODO(Paul): replace each "[...]" value. A URL that still starts with "[" opens nothing; the click is logged.
    /// </summary>
    static class Branding
    {
        // The Stripe Payment Link for the coffee. Stripe keeps client_reference_id with the payment: hopover-store-1_1_41 or hopover-exe-1_1_41
        // (the website uses hopover-site). Only letters, digits, "-" and "_": Stripe drops the whole value otherwise. Nothing about the PC or the user.
        public static string CoffeeUrl => "https://buy.stripe.com/5kQbJ3csm21Xfz64DhdjO00?client_reference_id=hopover-" +
            (Win32.IsStoreCopy() ? "store" : "exe") + "-" + BuildInfo.Version.Replace('.', '_');
        // The review dialog in the Store app. Only for the Store version: the Store takes reviews from its own users.
        public const string ReviewUrl = "ms-windows-store://review/?ProductId=9MXW03T66MRB";
        // The public Store page: for the portable exe, and when the Store app does not open.
        public const string StorePageUrl = "https://apps.microsoft.com/detail/9MXW03T66MRB";
        // TODO(Paul): the public source repository.
        public const string SourceUrl = "https://github.com/aivorynet/hopover";

        public const string PriceLabel = "pay what you want, €5 suggested";
        public const string LicenceName = "PolyForm Shield 1.0.0";
        public const string ReviewSite = "the Microsoft Store";
    }
}
