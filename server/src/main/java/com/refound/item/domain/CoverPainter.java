package com.refound.item.domain;

import com.refound.common.Jpeg;
import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.geom.Ellipse2D;
import java.awt.geom.Path2D;
import java.awt.geom.Rectangle2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.List;
import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;

/**
 * Vẽ nét che đen đặc lên ảnh JPEG (13.2). Server tự vẽ từ ảnh gốc, app chỉ gửi nét, nên bản công khai luôn đúng là
 * ảnh đó đã che.
 */
public final class CoverPainter {

    private CoverPainter() {}

    /** JPEG đã che với chất lượng {@code quality} (0–1), {@code null} nếu không giải mã được ảnh. */
    public static byte[] paint(byte[] jpeg, List<CoverMark> marks, float quality) {
        if (Jpeg.tooLarge(jpeg)) { // lớp thứ hai sau kiểm ở ItemService: không giải nén ảnh khổng lồ
            return null;
        }
        BufferedImage src;
        try {
            src = ImageIO.read(new ByteArrayInputStream(jpeg));
        } catch (IOException | RuntimeException e) {
            return null;
        }
        if (src == null) {
            return null;
        }
        int w = src.getWidth();
        int h = src.getHeight();
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        try {
            g.drawImage(src, 0, 0, null);
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setColor(Color.BLACK);
            double longSide = Math.max(w, h);
            for (CoverMark m : marks) {
                if ("rect".equals(m.kind())) {
                    g.fill(new Rectangle2D.Double(m.x() * w, m.y() * h, m.width() * w, m.height() * h));
                    continue;
                }
                double stroke = m.width() * longSide;
                List<double[]> pts = m.points();
                if (pts.size() == 1) { // chạm rồi nhấc: một chấm tròn
                    double[] p = pts.get(0);
                    g.fill(new Ellipse2D.Double(p[0] * w - stroke / 2, p[1] * h - stroke / 2, stroke, stroke));
                    continue;
                }
                Path2D.Double path = new Path2D.Double();
                path.moveTo(pts.get(0)[0] * w, pts.get(0)[1] * h);
                for (double[] p : pts.subList(1, pts.size())) {
                    path.lineTo(p[0] * w, p[1] * h);
                }
                g.setStroke(new BasicStroke((float) stroke, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
                g.draw(path);
            }
        } finally {
            g.dispose();
        }
        return encode(img, quality);
    }

    private static byte[] encode(BufferedImage img, float quality) {
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
        ImageWriteParam param = writer.getDefaultWriteParam();
        param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
        param.setCompressionQuality(quality);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (ImageOutputStream ios = ImageIO.createImageOutputStream(out)) {
            writer.setOutput(ios);
            writer.write(null, new IIOImage(img, null, null), param);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        } finally {
            writer.dispose();
        }
        return out.toByteArray();
    }
}
