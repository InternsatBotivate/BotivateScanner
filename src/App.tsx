import { QRCodeSVG } from "qrcode.react"
import { useState, useEffect } from "react"
import { Phone, Mail, MapPin, Globe, Download, QrCode } from "lucide-react"
import jsPDF from "jspdf"
import QRCodeLib from "qrcode"

interface ContactInfo {
  firstName: string
  lastName: string
  title: string
  organization: string
  phone: string
  email: string
  address: string
  website: string
}

function App() {
  const [screenSize, setScreenSize] = useState({ width: 1024 })

  useEffect(() => {
    setScreenSize({ width: window.innerWidth })

    const handleResize = () => {
      setScreenSize({ width: window.innerWidth })
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const getQRSize = (baseSize: number) => {
    if (screenSize.width < 640) return baseSize - 50
    if (screenSize.width < 1024) return baseSize - 20
    return baseSize
  }

  const contactInfo: ContactInfo = {
    firstName: "Satyendra",
    lastName: "Tandan",
    title: "Founder & CEO",
    organization: "Botivate Services LLP",
    phone: "8871527519",
    email: "satyendra@botivate.in",
    address: "Office No - 224, Shriram Business Park, Amaseoni, Vidhan Sabha Rd, Raipur, Chhattisgarh 493111",
    website: "www.botivate.in",
  }

  const generateVCard = (contact: ContactInfo): string => {
    return `BEGIN:VCARD
VERSION:3.0
N:${contact.lastName};${contact.firstName};;;
FN:${contact.firstName} ${contact.lastName}
TITLE:${contact.title}
ORG:${contact.organization}
TEL:+91${contact.phone}
EMAIL:${contact.email}
ADR:;;${contact.address};;;;
URL:${contact.website}
END:VCARD`.trim()
  }

  const generateQRCodeDataURL = async (text: string, options = {}): Promise<string> => {
    try {
      const qrOptions = {
        errorCorrectionLevel: "H",
        type: "image/png",
        quality: 0.95,
        margin: 1,
        color: {
          dark: "#000000",
          light: "#FFFFFF",
        },
        width: 500,
        ...options,
      }

      const dataURL = await QRCodeLib.toDataURL(text, qrOptions)
      return dataURL
    } catch (error) {
      console.error("QR Code generation failed:", error)
      throw error
    }
  }

  const loadImageAsDataURL = (imgId: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = document.getElementById(imgId) as HTMLImageElement
      if (!img) {
        console.error(`Image with id ${imgId} not found`)
        reject(new Error(`Image with id ${imgId} not found`))
        return
      }

      if (img.complete && img.naturalWidth > 0) {
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth || img.width
        canvas.height = img.naturalHeight || img.height
        const ctx = canvas.getContext('2d')

        if (!ctx) {
          reject(new Error('Failed to get canvas context'))
          return
        }

        ctx.drawImage(img, 0, 0)

        try {
          const dataURL = canvas.toDataURL('image/png')
          console.log(`${imgId} converted to data URL successfully`)
          resolve(dataURL)
        } catch (error) {
          console.error(`Error converting ${imgId}:`, error)
          reject(error)
        }
      } else {
        img.onload = () => {
          const canvas = document.createElement('canvas')
          canvas.width = img.naturalWidth || img.width
          canvas.height = img.naturalHeight || img.height
          const ctx = canvas.getContext('2d')

          if (!ctx) {
            reject(new Error('Failed to get canvas context'))
            return
          }

          ctx.drawImage(img, 0, 0)

          try {
            const dataURL = canvas.toDataURL('image/png')
            console.log(`${imgId} converted to data URL successfully`)
            resolve(dataURL)
          } catch (error) {
            console.error(`Error converting ${imgId}:`, error)
            reject(error)
          }
        }

        img.onerror = () => {
          console.error(`Failed to load image: ${imgId}`)
          reject(new Error(`Failed to load image: ${imgId}`))
        }
      }
    })
  }

  const createCircularImage = async (imgDataURL: string, size: number): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')

        if (!ctx) {
          reject(new Error('Failed to get canvas context'))
          return
        }

        ctx.fillStyle = '#FFFFFF'
        ctx.beginPath()
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
        ctx.fill()

        ctx.save()

        const circleRadius = (size / 2) * 0.9
        ctx.beginPath()
        ctx.arc(size / 2, size / 2, circleRadius, 0, Math.PI * 2)
        ctx.closePath()
        ctx.clip()

        const imgAspect = img.width / img.height
        let drawWidth, drawHeight, drawX, drawY

        if (imgAspect > 1) {
          drawHeight = circleRadius * 2 * 0.85
          drawWidth = drawHeight * imgAspect
        } else {
          drawWidth = circleRadius * 2 * 0.85
          drawHeight = drawWidth / imgAspect
        }

        drawX = (size - drawWidth) / 2
        drawY = (size - drawHeight) / 2

        ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight)

        ctx.restore()

        ctx.strokeStyle = '#E5E7EB'
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.arc(size / 2, size / 2, (size / 2) - 2, 0, Math.PI * 2)
        ctx.stroke()

        try {
          const circularDataURL = canvas.toDataURL('image/png')
          resolve(circularDataURL)
        } catch (error) {
          reject(error)
        }
      }
      img.onerror = () => reject(new Error('Failed to load image for circular conversion'))
      img.src = imgDataURL
    })
  }

  const downloadContactPDF = async () => {
    try {
      await new Promise(resolve => setTimeout(resolve, 100))
      const pdf = new jsPDF("p", "mm", "a4")
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      pdf.setFillColor(255, 255, 255)
      pdf.rect(0, 0, pageWidth, pageHeight, "F")

      try {
        console.log("Generating contact QR code...")
        const vCardData = generateVCard(contactInfo)

        const contactQRDataURL = await generateQRCodeDataURL(vCardData, {
          color: {
            dark: "#000000",
            light: "#FFFFFF",
          },
          width: 600,
        })

        const qrSize = 100
        const qrX = (pageWidth - qrSize) / 2
        const qrY = 80

        pdf.addImage(contactQRDataURL, "PNG", qrX, qrY, qrSize, qrSize)

        try {
          console.log("Loading Botivate Logo...")
          const logoDataURL = await loadImageAsDataURL('botivate-logo')
          console.log("Botivate Logo loaded, creating circular version...")

          const circularLogoDataURL = await createCircularImage(logoDataURL, 400)

          const logoSize = 40
          const logoX = qrX + (qrSize - logoSize) / 2
          const logoY = qrY + (qrSize - logoSize) / 2

          pdf.addImage(circularLogoDataURL, "PNG", logoX, logoY, logoSize, logoSize)
          console.log("Circular Botivate Logo added to QR code center successfully")
        } catch (error) {
          console.error("Logo error:", error)
          console.log("QR code will be generated without logo overlay")
        }

        const textY = qrY + qrSize + 20
        pdf.setTextColor(0, 0, 0)
        pdf.setFontSize(24)
        pdf.setFont("helvetica", "bold")
        pdf.text("Save Us", pageWidth / 2, textY, { align: "center" })

        const textWidth = pdf.getTextWidth("Save Us")
        const underlineY = textY + 2
        const underlineStartX = (pageWidth - textWidth) / 2
        const underlineEndX = (pageWidth + textWidth) / 2
        pdf.setLineWidth(0.8)
        pdf.line(underlineStartX, underlineY, underlineEndX, underlineY)

        console.log("Contact QR code added successfully")
      } catch (error) {
        console.error("Contact QR code generation failed:", error)

        const qrSize = 100
        const qrX = (pageWidth - qrSize) / 2
        const qrY = 80

        pdf.setFillColor(200, 200, 200)
        pdf.rect(qrX, qrY, qrSize, qrSize, "F")

        pdf.setTextColor(0, 0, 0)
        pdf.setFontSize(18)
        pdf.setFont("helvetica", "bold")
        pdf.text("QR CODE", pageWidth / 2, qrY + qrSize/2, { align: "center" })

        const textY = qrY + qrSize + 20
        pdf.setFontSize(24)
        pdf.text("Save Us", pageWidth / 2, textY, { align: "center" })

        const textWidth = pdf.getTextWidth("Save Us")
        const underlineY = textY + 2
        const underlineStartX = (pageWidth - textWidth) / 2
        const underlineEndX = (pageWidth + textWidth) / 2
        pdf.setLineWidth(0.8)
        pdf.line(underlineStartX, underlineY, underlineEndX, underlineY)
      }

      pdf.save(`Botivate-Save-Us-QR.pdf`)
      console.log("Contact PDF generated successfully!")
    } catch (error) {
      console.error("Error generating Contact PDF:", error)
      alert("There was an error generating the Contact PDF. Please try again.")
    }
  }

  const vCardData = generateVCard(contactInfo)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50 p-4 sm:p-6 lg:p-8">
      <img
        id="botivate-logo"
        src="/images/Botivate.png"
        alt="Botivate Logo"
        className="hidden"
        crossOrigin="anonymous"
        onLoad={() => console.log("Botivate Logo loaded successfully")}
        onError={(e) => console.error("Botivate Logo failed to load:", e)}
      />

      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-8 sm:mb-12 bg-white/95 backdrop-blur-sm rounded-2xl sm:rounded-3xl shadow-2xl p-6 sm:p-8 lg:p-10 border border-white/30 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-cyan-400/5 to-blue-500/5"></div>

          <div className="flex flex-col sm:flex-row items-center justify-center mb-4 sm:mb-6 relative z-10">
            <div className="mb-4 sm:mb-0 sm:mr-6">
              <img
                src="/images/Botivate.png"
                alt="Botivate Logo"
                className="h-20 sm:h-24 w-auto rounded-lg shadow-lg"
              />
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 mb-2 sm:mb-4 bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
            Botivate Services LLP
          </h1>
          <p className="text-lg sm:text-xl lg:text-2xl text-gray-700 font-semibold mb-1 sm:mb-2">
            Powering Businesses On Autopilot
          </p>
          <p className="text-sm sm:text-base lg:text-lg text-gray-600">
            Professional Contact QR Generator
          </p>
        </div>

        <div className="border-0 shadow-2xl bg-white/95 backdrop-blur-sm relative overflow-hidden mb-8 rounded-2xl">
          <div className="bg-gradient-to-r from-slate-700 to-slate-800 text-white rounded-t-2xl text-center p-6">
            <h2 className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 text-xl sm:text-2xl font-bold mb-2">
              <QrCode className="h-6 w-6 sm:h-8 sm:w-8" />
              Save Us
            </h2>
            <p className="text-slate-200 text-base sm:text-lg">
              Scan to instantly save contact information
            </p>
          </div>

          <div className="p-6 sm:p-8 lg:p-12 text-center bg-gradient-to-br from-gray-50 to-white">
            <div className="flex justify-center mb-6 sm:mb-8">
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-cyan-600 rounded-2xl sm:rounded-3xl blur-xl sm:blur-2xl opacity-30 group-hover:opacity-50 transition-opacity duration-500 animate-pulse"></div>

                <div
                  id="qr-code"
                  className="relative bg-white p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl shadow-2xl border-2 sm:border-4 border-gray-100 transform hover:scale-105 transition-all duration-500"
                >
                  <style>{`
                    #qr-code image {
                      border-radius: 50%;
                    }
                  `}</style>
                  <QRCodeSVG
                    value={vCardData}
                    size={getQRSize(300)}
                    level="H"
                    includeMargin={true}
                    fgColor="black"
                    bgColor="#ffffff"
                    imageSettings={{
                      src: "/images/Botivate.png",
                      height: 70,
                      width: 70,
                      excavate: true,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
              <div className="bg-gradient-to-br from-slate-700 to-slate-900 text-white p-4 sm:p-6 rounded-xl sm:rounded-2xl shadow-xl">
                <div className="flex items-center justify-center mb-3 sm:mb-4">
                  <img
                    src="/images/Botivate.png"
                    alt="Botivate Logo"
                    className="h-12 w-auto rounded-lg"
                  />
                </div>

                <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-white mb-2">
                  {contactInfo.firstName.toUpperCase()} {contactInfo.lastName.toUpperCase()}
                </h3>
                <p className="text-sm sm:text-base lg:text-lg text-gray-200 mb-3 sm:mb-4">
                  {contactInfo.title}
                </p>

                <div className="space-y-2 sm:space-y-3">
                  <div className="flex items-center">
                    <div className="bg-blue-500 p-1.5 sm:p-2 rounded-lg mr-2 sm:mr-3 flex-shrink-0">
                      <Phone className="h-3 w-3 sm:h-4 sm:w-4 text-white" />
                    </div>
                    <span className="text-sm sm:text-base font-semibold break-all">+91 {contactInfo.phone}</span>
                  </div>
                  <div className="flex items-center">
                    <div className="bg-blue-500 p-1.5 sm:p-2 rounded-lg mr-2 sm:mr-3 flex-shrink-0">
                      <Mail className="h-3 w-3 sm:h-4 sm:w-4 text-white" />
                    </div>
                    <span className="text-xs sm:text-sm break-all">{contactInfo.email}</span>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-gray-50 to-white p-4 sm:p-6 rounded-xl sm:rounded-2xl shadow-xl border-2 border-gray-100">
                <div className="text-center mb-3 sm:mb-4">
                  <div className="flex items-center justify-center mb-3">
                    <img
                      src="/images/Botivate.png"
                      alt="Botivate Logo"
                      className="h-16 w-auto rounded-xl shadow-lg"
                    />
                  </div>
                </div>

                <h4 className="text-base sm:text-lg lg:text-xl font-bold text-gray-900 mb-3 sm:mb-4 text-center">
                  Botivate Services LLP
                </h4>

                <div className="space-y-3 text-sm sm:text-base text-gray-700">
                  <div className="flex items-start">
                    <MapPin className="h-5 w-5 text-blue-600 mr-2 flex-shrink-0 mt-1" />
                    <p className="leading-relaxed">{contactInfo.address}</p>
                  </div>

                  <div className="flex items-center">
                    <Globe className="h-5 w-5 text-blue-600 mr-2 flex-shrink-0" />
                    <a
                      href={`https://${contactInfo.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 font-semibold hover:underline"
                    >
                      {contactInfo.website}
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4 sm:space-y-6">
              <button
                onClick={downloadContactPDF}
                className="w-full sm:w-auto bg-gradient-to-r from-slate-700 to-slate-900 hover:from-slate-800 hover:to-black text-white font-bold py-3 sm:py-4 px-8 sm:px-12 rounded-xl sm:rounded-2xl shadow-2xl transform hover:scale-105 transition-all duration-300 text-base sm:text-lg"
              >
                <Download className="inline-block h-5 w-5 sm:h-6 sm:w-6 mr-2 sm:mr-3" />
                Download Contact PDF
              </button>

              <div className="bg-gradient-to-r from-blue-100 to-cyan-100 p-4 sm:p-6 rounded-xl sm:rounded-2xl border border-blue-200">
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 text-gray-700">
                  <div className="text-center">
                    <Phone className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 mx-auto mb-2" />
                    <p className="text-xs sm:text-sm font-semibold">iPhone Camera</p>
                  </div>
                  <div className="text-center">
                    <QrCode className="h-6 w-6 sm:h-8 sm:w-8 text-gray-600 mx-auto mb-2" />
                    <p className="text-xs sm:text-sm font-semibold">Android Camera</p>
                  </div>
                  <div className="text-center">
                    <QrCode className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 mx-auto mb-2" />
                    <p className="text-xs sm:text-sm font-semibold">QR Scanner Apps</p>
                  </div>
                </div>
                <p className="text-center text-gray-600 mt-3 sm:mt-4 font-semibold text-sm sm:text-base">
                  Universal compatibility - Works with all devices and QR scanner apps
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center bg-gradient-to-r from-slate-700 to-slate-900 text-white p-6 sm:p-8 rounded-xl sm:rounded-2xl shadow-2xl">
          <div className="flex flex-col sm:flex-row items-center justify-center mb-4">
            <img
              src="/images/Botivate.png"
              alt="Botivate Logo"
              className="h-12 sm:h-16 w-auto mb-3 sm:mb-0 sm:mr-4 rounded-lg"
            />
            <span className="text-2xl sm:text-4xl font-bold">Botivate</span>
          </div>
          <p className="text-slate-300 text-lg sm:text-xl font-semibold mb-2">Powering Businesses On Autopilot</p>
          <p className="text-slate-200 text-base sm:text-lg">Business Automation & AI Solutions</p>
        </div>
      </div>
    </div>
  )
}

export default App
