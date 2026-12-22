using System;
using System.Windows.Forms;
using System.Threading.Tasks;
using System.Drawing;
using System.Net;
using System.Net.Http;
using System.Text.RegularExpressions;
using System.Linq;
using System.Web.Script.Serialization;
using System.IO;
using System.Diagnostics;
using System.Reflection;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

class Entry {
 public static bool photos,individual,specifications,parts;
 public static string sectionFilter;
 public static string root=AppDomain.CurrentDomain.BaseDirectory;
 [System.Runtime.InteropServices.DllImport("kernel32.dll",CharSet=System.Runtime.InteropServices.CharSet.Unicode)]
 static extern bool SetDllDirectory(string folder);
 [STAThread] public static void Main(string[] args) {
  string lib=Path.Combine(root,"Runtime");
  AppDomain.CurrentDomain.AssemblyResolve += delegate(object sender, ResolveEventArgs e) {
   string n=new AssemblyName(e.Name).Name;
   if(n=="Microsoft.Web.WebView2.Core"||n=="Microsoft.Web.WebView2.WinForms")return Assembly.LoadFrom(Path.Combine(lib,n+".dll"));
   return null;
  };
  SetDllDirectory(lib);
  ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
  Application.EnableVisualStyles();
  individual=args.Length>0&&args[0]=="--missing-photos";
  parts=args.Length>0&&args[0]=="--parts-specs";
  sectionFilter=parts&&args.Length>1?args[1]:"";
  specifications=parts||args.Length>0&&args[0]=="--catalog-specs";
  photos=individual||specifications||args.Length>0&&args[0]=="--catalog-photos";
  Run(photos||args.Length>0&&args[0]=="--check");
 }
 [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
 static void Run(bool test){Application.Run(new Lab(test));}
}
class Lab:Form {
 WebView2 app=new WebView2(),shop=new WebView2();
 Form browser;
 string home=new Uri(Path.Combine(Entry.root,"PC-Lab.html")).AbsoluteUri;
 bool test,manual,busy;
 string script;
 readonly HttpClient publicPages=new HttpClient(new HttpClientHandler{AutomaticDecompression=DecompressionMethods.GZip|DecompressionMethods.Deflate,AllowAutoRedirect=false}){Timeout=TimeSpan.FromSeconds(32)};
 readonly JavaScriptSerializer serializer=new JavaScriptSerializer(){MaxJsonLength=4000000};
 async Task Table(int number) {
  try {
   string url="https://pcstonks.com/catalog/"+(number==1?"":"?page="+number);
   var html=await publicPages.GetStringAsync(url);
   if(html.Length>550000)throw new IOException();
   int first=html.IndexOf("<div class=\"table-row\">",StringComparison.Ordinal);
   int last=Regex.Matches(html,@"/catalog/\?page=(\d{1,5})").Cast<Match>().Select(x=>Int32.Parse(x.Groups[1].Value)).DefaultIfEmpty(number).Max();
   Send(serializer.Serialize(new{table=number,total=Math.Min(last,5000),body=first>=0?html.Substring(first):""}));
   Log("Price table "+number+"/"+last+" rows="+Regex.Matches(html,"data-json=").Count);
  }catch(Exception ex){Log(ex.GetBaseException().Message);Send(serializer.Serialize(new{table=number,total=0,body=""}));}
 }
 async Task Mirror(string query) {
  try {
   var uri="https://pcstonks.com/catalog/?name="+Uri.EscapeDataString(query);
   var html=await publicPages.GetStringAsync(uri);
   if(html.Length>550000)throw new IOException();
   int first=html.IndexOf("<div class=\"table-row\">",StringComparison.Ordinal);
   Send(serializer.Serialize(new{mirror=true,query=query,body=first>=0?html.Substring(first):""}));
   if(test)Log("Public price search "+query+" rows="+(Regex.Matches(html,"data-json=").Count));
  }catch(Exception ex){Log(ex.GetBaseException().Message);Send(serializer.Serialize(new{mirror=true,query=query,body=""}));}
 }
 bool scanning;
 async Task Catalog(){
  if(scanning)return;
  scanning=true;
  try{
   string xml=await publicPages.GetStringAsync("https://www.dns-shop.ru/sitemap.xml");
   var pages=Regex.Matches(xml,@"<loc>https://www\.dns-shop\.ru/sitemap-products(\d{1,3})\.xml</loc>");
   if(pages.Count==0)throw new IOException();
   int count=0;
   foreach(Match m in pages){
    if(!scanning||IsDisposed)break;
    var s=await publicPages.GetStringAsync("https://www.dns-shop.ru/sitemap-products"+m.Groups[1].Value+".xml");
    var rows=Regex.Matches(s,@"<loc>https://www\.dns-shop\.ru/product/([a-f0-9]{16})/((?:korpus-|processor-|materinskaa-plata-|sistema-ohlazdenia-|operativnaa-pamat-|termopasta-|blok-pitania-|videokarta-|kuler-|ventilator-|\d+-(?:gb|tb)-)[a-z0-9_-]+)/</loc>").Cast<Match>().Select(x=>new[]{x.Groups[1].Value,x.Groups[2].Value}).ToArray();
    if(rows.Length==0&&!s.Contains("<urlset"))throw new IOException();
    count++;
    if(test&&count==pages.Count)Log("Sitemap processed: "+count);
    if(scanning)Send(serializer.Serialize(new{products=rows,number=count,total=pages.Count}));
    await Task.Delay(2500);
   }
  }catch(Exception e){Log(e.GetBaseException().Message);Send("{\"mapsError\":true}");}
  finally{scanning=false;}
 }
 void Log(string t){if(test)File.AppendAllText("host-check.txt",t+"\r\n");}
 public Lab(bool t){
  test=t;Text="PC Lab   •   Мастерская";Width=1440;Height=920;MinimumSize=new Size(850,620);
  StartPosition=FormStartPosition.CenterScreen;WindowState=t?FormWindowState.Minimized:FormWindowState.Maximized;
  BackColor=Color.FromArgb(15,18,26);
  app.Dock=DockStyle.Fill;Controls.Add(app);app.DefaultBackgroundColor=BackColor;
  browser=new Form{Width=1140,Height=800,Text="DNS   •   Выбери город и закрой окно, чтобы продолжить обновление",StartPosition=FormStartPosition.CenterScreen};
  browser.Controls.Add(shop);shop.Dock=DockStyle.Fill;browser.PerformLayout();shop.Size=browser.ClientSize;
  browser.FormClosing+=(s,e)=>{if(e.CloseReason==CloseReason.UserClosing){e.Cancel=true;browser.Hide();manual=false;Send("{\"closed\":true}");}};
  Shown+=Start;
 }
 protected override void OnFormClosed(FormClosedEventArgs e){browser.Dispose();base.OnFormClosed(e);}
 static bool Valid(string s){
  Uri uri;return Uri.TryCreate(s,UriKind.Absolute,out uri)&&uri.Scheme=="https"&&uri.Host=="www.dns-shop.ru"&&uri.IsDefaultPort&&uri.UserInfo=="";
 }
 void Send(string json){if(app.CoreWebView2!=null&&app.Source.AbsoluteUri==home)app.CoreWebView2.PostWebMessageAsJson(json);}
 async void Start(object sender,EventArgs args){
  try {
   if(test){Hide();File.WriteAllText("host-check.txt","init\r\n");}
   var env=await CoreWebView2Environment.CreateAsync(null,test?Path.Combine(Entry.root,"CheckWebV4"):Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"PC Lab","WebView"));
   await app.EnsureCoreWebView2Async(env);
   browser.CreateControl();var hwnd=browser.Handle;shop.CreateControl();var handle=shop.Handle;
   await shop.EnsureCoreWebView2Async(env);
   using(var reader=new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("reader")))script=reader.ReadToEnd();
   app.CoreWebView2.NavigationStarting+=(s,e)=>{if(e.Uri!=home)e.Cancel=true;};
   app.CoreWebView2.NewWindowRequested+=(s,e)=>{e.Handled=true;if(Valid(e.Uri)||Regex.IsMatch(e.Uri,@"^https://(pcstonks\.com/catalog/|sketchfab\.com/3d-models/|creativecommons\.org/licenses/by/4\.0/|github\.com/Jacob-Baker-Git/CustomPc/)"))Process.Start(new ProcessStartInfo(e.Uri){UseShellExecute=true});};
   shop.CoreWebView2.Settings.IsWebMessageEnabled=false;
   shop.CoreWebView2.Settings.AreHostObjectsAllowed=false;
   shop.CoreWebView2.NavigationStarting+=(s,e)=>{if(!Valid(e.Uri))e.Cancel=true;};
   shop.CoreWebView2.NewWindowRequested+=(s,e)=>{e.Handled=true;if(manual&&Valid(e.Uri))shop.CoreWebView2.Navigate(e.Uri);};
   shop.CoreWebView2.DownloadStarting+=(s,e)=>{e.Cancel=true;};
   shop.CoreWebView2.PermissionRequested+=(s,e)=>{e.State=CoreWebView2PermissionState.Deny;};
   app.CoreWebView2.WebMessageReceived+=async (s,e)=>{
    if(e.Source!=home)return;
    string url=e.TryGetWebMessageAsString();
    if(url.StartsWith("price:")&&url.Length<=172){await Mirror(url.Substring(6));return;}
    if(url=="maps"){await Catalog();return;}
    if(Regex.IsMatch(url,@"^table:[1-9]\d{0,3}$")){int n=Int32.Parse(url.Substring(6));if(n<=5000)await Table(n);return;}
    if(url=="stop"){scanning=false;return;}
    if(url=="city"){
     manual=true;browser.Show(this);browser.BringToFront();
     shop.CoreWebView2.Navigate("https://www.dns-shop.ru/");
    }else if(!manual&&!busy&&Valid(url)&&(new Uri(url).AbsolutePath.StartsWith("/catalog/")||new Uri(url).AbsolutePath.StartsWith("/product/")))await Read(url);
   };
   if(Entry.individual){
    var output=Path.Combine(Entry.root,"product-photos");
    Directory.CreateDirectory(output);
    foreach(string link in File.ReadLines(Path.Combine(Entry.root,"missing.txt")).Distinct().Take(150)){
     if(!Valid(link)||!Regex.IsMatch(link,@"^https://www\.dns-shop\.ru/product/[0-9a-f]{16}/(?:korpus-|sistema-ohlazdenia-)[a-z0-9_-]+/$"))continue;
     exportPath=Path.Combine(output,link.Split('/')[4]+".json");
     if(File.Exists(exportPath))continue;
     await Read(link);
     if(accessDenied)break;
     await Task.Delay(1650);
    }
    Close();return;
   }
   if(Entry.photos){
    // A bounded, resumable snapshot of public product metadata for offline builds.
    var categories=Entry.parts ? new[]{
     "17a89aab16404e77/videokarty","17a89a0416404e77/materinskie-platy",
     "17a89c2216404e77/bloki-pitania","dd58148920724e77/ssd-m2-nakopiteli",
     "17a899cd16404e77/processory","17a9cc2d16404e77/kulery-dla-processorov",
     "17a89a3916404e77/operativnaa-pamat-dimm","17a9cf0216404e77/ventilatory-dla-korpusa"
    } : new[]{"17a89c5616404e77/korpusa","17a9cc9816404e77/sistemy-zidkostnogo-ohlazdenia"};
    foreach(var section in categories){
     if(Entry.sectionFilter.Length>0&&section.Split('/')[1]!=Entry.sectionFilter)continue;
     int last=Entry.parts?60:section.EndsWith("korpusa")?82:33;
     string output=Path.Combine(Entry.root,Entry.specifications?"details":"snapshot");
     Directory.CreateDirectory(output);
     for(int i=1;i<=last;i++){
      exportPath=Path.Combine(output,section.Split('/')[1]+"-"+i+".json");
      if(File.Exists(exportPath)){
       if(Entry.parts&&File.Exists(exportPath+".last"))break;
       continue;
      }
      await Read("https://www.dns-shop.ru/catalog/"+section+"/?p="+i);
      if(!File.Exists(exportPath)){Close();return;}
      await Task.Delay(2100);
      if(Entry.parts&&File.Exists(exportPath+".last"))break;
     }
    }
    Close();return;
   }
   app.Source=new Uri(home);
   if(test){
    await Task.Delay(2400);
    Log(await app.ExecuteScriptAsync("document.title+' | '+(document.querySelector('#hud')?.innerText||'')+' | '+!!document.querySelector('canvas')?.getContext('webgl2')"));
    Log(await app.ExecuteScriptAsync("document.querySelector('[data-act=\\\"choose:case\\\"]')?.click();document.querySelector('#query').value='Lian Li B4W';document.querySelector('#query').dispatchEvent(new Event('input'));document.querySelector('#found').innerText"));
    for(int n=0;n<30&&(busy||n<12);n++)await Task.Delay(1000);
    Log(await app.ExecuteScriptAsync("document.querySelector('#hud')?.innerText+' | Photos '+document.querySelectorAll('.miniature.real').length+' widths '+Array.from(document.querySelectorAll('#side img, #productPhoto img')).map(a=>a.naturalWidth).join('/')"));
    Log(await app.ExecuteScriptAsync("document.querySelector('.scanBadge')?.click();document.querySelector('#scanState')?.innerText"));
    await app.ExecuteScriptAsync("document.querySelector('dialog')?.close();document.querySelector('[data-act=back]')?.click()");
    await app.ExecuteScriptAsync("document.querySelector('[data-act=manual]')?.click()");
    await Task.Delay(1000);
    Log(await app.ExecuteScriptAsync("document.querySelector('#hud')?.innerText"));
    await app.ExecuteScriptAsync("document.querySelector('[data-act=design]')?.click()");
    Log(await app.ExecuteScriptAsync("document.querySelector('.source')?.textContent+' | '+document.querySelector('.total')?.textContent"));
    Log(await app.ExecuteScriptAsync("document.querySelector('[data-act=prices]')?.click(); document.querySelector('dialog')?.innerText?.slice(0,410)"));
    Close();
   }
  }catch(Exception e){if(test)Log(e.ToString());else MessageBox.Show("Не удалось открыть PC Lab. Проверь наличие Microsoft Edge WebView2 и папки Runtime.\r\n"+e.Message);Close();}
 }
 bool accessDenied;
 string exportPath;
 async Task Read(string url){
  if(busy)return;
  busy=true;
  try{
   var t=new TaskCompletionSource<int>();
   int observed=0;
   EventHandler<CoreWebView2NavigationCompletedEventArgs> done=(s,e)=>{observed=e.HttpStatusCode;if(observed!=401)t.TrySetResult(observed);};
   shop.NavigationCompleted+=done;
   shop.CoreWebView2.Navigate(url);
   await Task.WhenAny(t.Task,Task.Delay(24000));
   shop.NavigationCompleted-=done;
   int status=t.Task.IsCompleted?t.Task.Result:observed;
   accessDenied=status==429||status==403||status==401;
   string answer="null";
   if(status!=429&&status!=403&&status!=401&&status!=0){
    for(int n=0;n<5&&!manual;n++){
     await Task.Delay(1800);
     answer=await shop.ExecuteScriptAsync(script);
     if(Entry.individual&&n<3&&(answer.Contains("\"photo\":\"\"")||!answer.Contains("\"items\":[{")))continue;
     if(Entry.photos&&answer.Contains("\"items\":[{"))break;
     if(answer!="null"&&answer!="{}"&&answer.Contains("\"items\":[{")&&(n>=2||Regex.IsMatch(answer,"\"price\":[1-9]")))break;
    }
   }
   
   if(Entry.photos&&status==200&&answer.Contains("\"items\":[{")){
    string fields=Entry.specifications?"url,title,photo,desc":"url,title,photo";
    string listing=await shop.ExecuteScriptAsync("JSON.stringify(("+script.Trim().TrimEnd(';')+").items.map(({"+fields+"})=>({"+fields+"})))");
    var rows=serializer.Deserialize<string>(listing);
    if(rows!=null&&rows.Length>6){
     File.WriteAllText(exportPath,rows);
     if(Entry.parts&&answer.Contains("\"next\":false"))File.WriteAllText(exportPath+".last","");
    }
   }
   if(test&&url.Contains("/catalog/"))Log(await shop.ExecuteScriptAsync("document.title"));
   if(test)Log("DNS "+status+" "+url+" "+Regex.Matches(answer,"\"price\":[1-9]").Count+" prices, "+answer.Substring(0,Math.Min(answer.Length,170))+" "+answer.Substring(Math.Max(0,answer.Length-110)));
   if(!manual)Send("{\"code\":"+status+",\"page\":"+answer+"}");
  }catch(Exception e){Log(e.Message);if(!manual)Send("{\"code\":0}");}
  finally{busy=false;}
 }
}
