using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Reflection;
using System.Drawing;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
[assembly:AssemblyTitle("潮汐 · T15 本机求解器")]
[assembly:AssemblyDescription("棕色尘埃 2 · T15 水之统治者本机求解器　作者 · 菲比 × Codex")]
[assembly:AssemblyProduct("潮汐 · T15 本机求解器")]
[assembly:AssemblyVersion("5.5.0.0")]
static class Program {
 public static byte[] FileBytes(string key) {
    using (var data=Assembly.GetExecutingAssembly().GetManifestResourceStream(key))
    using (var m=new MemoryStream()) { data.CopyTo(m);return m.ToArray(); }
 }
 public static void Error(Exception e) {
    #if VERIFY
    File.WriteAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"error.txt"),e.ToString());
    #else
    MessageBox.Show("无法启动。请确认已安装 Microsoft Edge WebView2 运行时。\r\n"+e.Message,"潮汐 · T15 本机求解器",MessageBoxButtons.OK,MessageBoxIcon.Error);
    #endif
 }
 [STAThread] static void Main() {
    AppDomain.CurrentDomain.AssemblyResolve+=(obj,e)=>{
       var name=new AssemblyName(e.Name).Name;
       if(name=="Microsoft.Web.WebView2.Core"||name=="Microsoft.Web.WebView2.WinForms")return Assembly.Load(FileBytes(name));
       return null;
    };
    bool first;
    #if VERIFY
    const string suffix="Test";
    #else
    const string suffix="";
    #endif
    using (var mx=new Mutex(true,@"Local\BD2TideSearch15_v1"+suffix,out first)){
        if(!first){MessageBox.Show("摸轴器已在运行，请切换到已打开的窗口。","潮汐 · T15 本机求解器");return;}
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try {Application.Run(new MainWindow());}catch(Exception ex){Error(ex);}
    }
 }
}
partial class MainWindow:Form {
 #if VERIFY
 readonly string root=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"qa");
 #else
 readonly string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"BD2TideSearch15");
 #endif
 readonly WebView2 view=new WebView2();

 readonly Encoding enc=new UTF8Encoding(false);
 public MainWindow() {
    Text="潮汐   ·   水之统治者 Lv.15    /    T15 本机求解器";
    Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
    BackColor=Color.FromArgb(11,17,27);
    StartPosition=FormStartPosition.CenterScreen;
    var area=Screen.PrimaryScreen.WorkingArea;
    float scale;
    using(var g=CreateGraphics())scale=g.DpiX/96f;
    MinimumSize=new Size(Math.Min((int)(990*scale),area.Width),Math.Min((int)(660*scale),area.Height));
    Size=new Size(Math.Min((int)(1430*scale),area.Width-12),Math.Min((int)(952*scale),area.Height-12));
    if(area.Width<1440*scale||area.Height<960*scale)WindowState=FormWindowState.Maximized;
    view.Dock=DockStyle.Fill;view.DefaultBackgroundColor=BackColor;Controls.Add(view);
    Shown+=Start;
 }
 async void Start(object sender,EventArgs args){
    try{
       Directory.CreateDirectory(root);
       var sdk=Path.Combine(root,"wv-1.0.3351.48");
       Directory.CreateDirectory(sdk);
       var path=Path.Combine(sdk,"WebView2Loader.dll");
       var bytes=Program.FileBytes("loader");
       if(!File.Exists(path)||!File.ReadAllBytes(path).SequenceEqual(bytes))File.WriteAllBytes(path,bytes);
       CoreWebView2Environment.SetLoaderDllFolderPath(sdk);
       var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(root,"RaidView"),null);
       await view.EnsureCoreWebView2Async(env);
       var w=view.CoreWebView2;
       w.Settings.AreDefaultContextMenusEnabled=false;
       w.Settings.AreDevToolsEnabled=false;
       w.Settings.IsStatusBarEnabled=false;
       w.Settings.IsZoomControlEnabled=true;
       w.Settings.IsPasswordAutosaveEnabled=false;
       w.Settings.IsGeneralAutofillEnabled=false;
       w.Settings.AreBrowserAcceleratorKeysEnabled=false;
       w.Settings.IsWebMessageEnabled=true;
       w.Settings.IsBuiltInErrorPageEnabled=false;
       w.NewWindowRequested+=(s,e)=>e.Handled=true;
       w.NavigationStarting+=(s,e)=>{if(e.Uri!="https://tide.local/index.html"&&e.Uri!="about:blank")e.Cancel=true;};
       w.WebMessageReceived+=Receive;
       view.Resize+=(s,e)=>{if(view.Width>0)using(var g=CreateGraphics()){view.ZoomFactor=Math.Max(0.5,Math.Min(1.0,view.Width*96.0/g.DpiX/972));}};
       using(var g=CreateGraphics()){view.ZoomFactor=Math.Max(0.5,Math.Min(1.0,view.Width*96.0/g.DpiX/972));}

       const string home = "https://tide.local/index.html";
       var html=Program.FileBytes("app");
       w.AddWebResourceRequestedFilter(home,CoreWebView2WebResourceContext.Document);
       w.WebResourceRequested+=(s,e)=>{
          if(e.Request.Uri==home)e.Response=env.CreateWebResourceResponse(new MemoryStream(html),200,"OK","Content-Type: text/html; charset=UTF-8\r\nCache-Control: no-store");
       };
       w.Navigate(home);
    }catch(Exception ex){Program.Error(ex);Close();}
 }
 void Send(string tag,string data) {view.CoreWebView2.PostWebMessageAsString(tag+"|"+data);}
 void Receive(object obj,CoreWebView2WebMessageReceivedEventArgs ev){
   try{
    var msg=ev.TryGetWebMessageAsString();var n=msg.IndexOf('|');if(n<0)return;
    string tag=msg.Substring(0,n),value=msg.Substring(n+1);
    if(tag=="json"||tag=="png")BeginInvoke((Action)(()=>Export(tag,value)));
    if(tag=="copy"&&System.Text.RegularExpressions.Regex.IsMatch(value,"^GR[A-Z0-9]{8}$"))Clipboard.SetText(value);
    #if VERIFY
    if(tag=="ready")BeginInvoke((Action)Verify);
    #endif
   }catch(Exception e){Send("fail",e.Message);}
 } void Export(string type,string value){
   try{
     int at=value.IndexOf('|');if(at<0)return;
     var name=value.Substring(0,at);var data=value.Substring(at+1);
     foreach(char ch in Path.GetInvalidFileNameChars())name=name.Replace(ch,'_');
     using(var save=new SaveFileDialog{Title="导出排轴方案",FileName=name+"."+type,Filter=type=="png"?"PNG 图片|*.png":"排轴方案|*.json",DefaultExt=type,RestoreDirectory=true}){
        if(save.ShowDialog(this)!=DialogResult.OK)return;
        if(type=="png")File.WriteAllBytes(save.FileName,Convert.FromBase64String(data));
        else File.WriteAllText(save.FileName,data,enc);
        Send("info","导出完成");
     }
   }catch(Exception ex){Send("info","导出失败，"+ex.Message);}
 }

 #if VERIFY
 async void Verify(){
   try{
     var w=view.CoreWebView2;
     await Task.Delay(300);
     var a=await w.ExecuteScriptAsync("c=fresh();c.threads=2;c.seconds=2;c.fire[12]=1;refresh();run();[c.team,c.threads,running,document.querySelectorAll('[data-fire]').length]");
     await Task.Delay(2700);
     var b=await w.ExecuteScriptAsync("[running, logs.map(q=>q.tried),$('status').innerText,$('msg').innerText,!!result.near]");
     await w.ExecuteScriptAsync("c=fresh();c.threads=2;c.seconds=2;refresh();run()");
     await Task.Delay(2700);
     var d=await w.ExecuteScriptAsync("[running, logs.map(q=>q.tried), result.over?.total,document.querySelectorAll('.turn').length,$('msg').innerText]");
     using(var stream=File.Create(Path.Combine(root,"desktop.png")))await w.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
     File.WriteAllText(Path.Combine(root,"result.txt"),a+" "+b+" "+d,enc);
   }catch(Exception ex){Program.Error(ex);}finally{Close();}
 }
 #endif
}
